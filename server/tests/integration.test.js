import 'dotenv/config';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import { mkdirSync, writeFileSync } from 'node:fs';
// Integration tests must use the isolated test database; never clear user data.
const source =
  process.env.TEST_DATABASE_URL ||
  'postgresql://kaskos:kaskos@localhost:5432/kaskos_test?schema=public';
if (!new URL(source).pathname.endsWith('_test'))
  throw new Error('TEST_DATABASE_URL harus berakhiran _test.');
process.env.DATABASE_URL = source;
process.env.NODE_ENV = 'test';
const { app } = await import('../src/app.js');
const { prisma } = await import('../src/db/prisma.js');
let a, b, c, ua, ub, wa, ca, cb, txId, gid, members;
const post = (agent, url, data) => agent.post(`/api${url}`).send(data);
const get = (agent, url) => agent.get(`/api${url}`);
beforeAll(async () => {
  await prisma.bill.deleteMany();
  await prisma.settlement.deleteMany();
  await prisma.group.deleteMany();
  await prisma.user.deleteMany();
  a = request.agent(app);
  b = request.agent(app);
  c = request.agent(app);
  for (const [agent, n] of [
    [a, 'Ayu'],
    [b, 'Bima'],
    [c, 'Citra'],
  ]) {
    const r = await post(agent, '/auth/register', {
      name: n,
      email: `${n}@test.local`,
      password: 'Testing123',
      payday: 5,
      monthlyAllowance: 1500000,
    });
    expect(r.status).toBe(201);
  }
  ua = (await get(a, '/auth/me')).body.data;
  ub = (await get(b, '/auth/me')).body.data;
  wa = (await get(a, '/wallets')).body.data[0];
  ca = (await get(a, '/categories')).body.data.find((c) => c.name === 'Makan');
  cb = (await get(b, '/categories')).body.data.find((c) => c.name === 'Makan');
}, 30000);
afterAll(async () => {
  await prisma.$disconnect();
});
describe.sequential('API nyata PostgreSQL', () => {
  it('login, transaksi, dashboard, saldo dan alert dedupe', async () => {
    await a.patch(`/api/wallets/${wa.id}`).send({ initialBalance: 100000 });
    await a.put('/api/budgets').send({ items: [{ categoryId: ca.id, budgetAmount: 10000 }] });
    let r = await post(a, '/transactions', {
      type: 'EXPENSE',
      walletId: wa.id,
      categoryId: ca.id,
      amount: 8000,
      note: 'Makan siang',
    });
    expect(r.status).toBe(201);
    txId = r.body.data.transaction.id;
    expect(r.body.data.alerts.map((a) => a.threshold)).toEqual([80]);
    r = await post(a, '/transactions', {
      type: 'EXPENSE',
      walletId: wa.id,
      categoryId: ca.id,
      amount: 2000,
    });
    expect(r.body.data.alerts.map((a) => a.threshold)).toEqual([100]);
    r = await post(a, '/transactions', {
      type: 'EXPENSE',
      walletId: wa.id,
      categoryId: ca.id,
      amount: 1000,
    });
    expect(r.body.data.alerts).toEqual([]);
    const d = await get(a, '/dashboard');
    expect(d.status).toBe(200);
    expect(d.body.data.totalBalance).toBe(89000);
    expect(
      (await post(a, '/auth/login', { email: 'AYU@test.local', password: 'Testing123' })).status,
    ).toBe(200);
  });
  it('menolak akses lintas pengguna dan kategori asing', async () => {
    expect((await get(b, `/transactions/${txId}`)).status).toBe(404);
    expect((await b.patch(`/api/transactions/${txId}`).send({ note: 'bocor' })).status).toBe(404);
    expect((await b.patch(`/api/wallets/${wa.id}`).send({ name: 'bocor' })).status).toBe(404);
    expect(
      (
        await post(a, '/transactions', {
          type: 'EXPENSE',
          walletId: wa.id,
          categoryId: cb.id,
          amount: 1000,
        })
      ).status,
    ).toBe(404);
  });
  it('menjaga tepat satu dompet default', async () => {
    const r = await post(a, '/wallets', { name: 'Bank', type: 'BANK', isDefault: true });
    expect(r.status).toBe(201);
    const wallets = (await get(a, '/wallets')).body.data;
    expect(wallets.filter((w) => w.isDefault)).toHaveLength(1);
    expect((await a.patch(`/api/wallets/${r.body.data.id}`).send({ archived: true })).status).toBe(
      422,
    );
  });
  it('grup, tamu, porsi otomatis, saldo dan pelunasan', async () => {
    const g = await post(a, '/groups', { name: 'Grup Uji' });
    expect(g.status).toBe(201);
    gid = g.body.data.id;
    expect((await get(c, `/groups/${gid}`)).status).toBe(403);
    await post(b, '/groups/join', { inviteCode: g.body.data.inviteCode });
    await post(a, `/groups/${gid}/members`, { displayName: 'Tamu' });
    members = (await get(a, `/groups/${gid}`)).body.data.members;
    const payer = members.find((m) => m.userId === ua.id),
      borrower = members.find((m) => m.userId === ub.id);
    const bill = await post(a, `/groups/${gid}/bills`, {
      title: 'Makan bersama',
      items: [{ name: '', price: 0, qty: 1, assigneeIds: [] }],
      paidByMemberId: payer.id,
      participantIds: members.map((m) => m.id),
      splitMode: 'EQUAL',
      total: 90000,
      categoryName: 'Makan',
    });
    expect(bill.status).toBe(201);
    let state = (await get(a, `/groups/${gid}`)).body.data;
    expect(Object.values(state.nets).sort((a, b) => a - b)).toEqual([-30000, -30000, 60000]);
    expect((await get(b, '/transactions')).body.data.find((t) => t.billShareId).amount).toBe(30000);
    expect(
      (
        await b
          .patch(`/api/transactions/${(await get(b, '/transactions')).body.data[0].id}`)
          .send({ amount: 1 })
      ).status,
    ).toBe(422);
    const settlement = await post(b, `/groups/${gid}/settlements`, {
      fromMemberId: borrower.id,
      toMemberId: payer.id,
      amount: 30000,
    });
    expect(settlement.status).toBe(201);
    state = (await get(a, `/groups/${gid}`)).body.data;
    expect(state.nets[borrower.id]).toBe(0);
    expect(Object.values(state.nets).reduce((a, b) => a + b, 0)).toBe(0);
    expect((await get(c, `/bills/${bill.body.data.id}`)).status).toBe(403);
    expect((await b.delete(`/api/bills/${bill.body.data.id}`).send({})).status).toBe(403);
    expect((await a.delete(`/api/bills/${bill.body.data.id}`).send({})).status).toBe(200);
    expect((await get(b, '/transactions')).body.data.filter((t) => t.billShareId)).toHaveLength(0);
  });
  it.each(['PERCENT', 'EXACT', 'ITEMIZED'])(
    'sinkronisasi mode %s dan ubah tagihan',
    async (splitMode) => {
      const payer = members.find((m) => m.userId === ua.id);
      const ids = members.map((m) => m.id);
      const body = {
        title: 'Uji ' + splitMode,
        paidByMemberId: payer.id,
        participantIds: ids,
        splitMode,
        total: 10001,
        categoryName: 'Makan',
        percents: Object.fromEntries(ids.map((id, i) => [id, [5000, 3000, 2000][i]])),
        amounts: Object.fromEntries(ids.map((id, i) => [id, [5001, 3000, 2000][i]])),
        items: [{ name: 'Makan', price: 5000, qty: 3, assigneeIds: ids }],
        extraAmount: -1000,
      };
      const r = await post(a, `/groups/${gid}/bills`, body);
      expect(r.status).toBe(201);
      expect(r.body.data.shares.reduce((n, s) => n + s.amount, 0)).toBe(
        splitMode === 'ITEMIZED' ? 14000 : 10001,
      );
      const updated = await a
        .patch(`/api/bills/${r.body.data.id}`)
        .send({ ...body, title: 'Judul baru' });
      expect(updated.status).toBe(200);
      const shares = await prisma.transaction.findMany({
        where: { billShare: { billId: r.body.data.id } },
      });
      expect(shares).toHaveLength(2);
      expect(shares.every((t) => t.note === 'Judul baru')).toBe(true);
      const nets = (await get(a, `/groups/${gid}`)).body.data.nets;
      expect(Object.values(nets).reduce((a, b) => a + b, 0)).toBe(0);
    },
  );
  it('dashboard dengan 5.000 transaksi menggunakan agregasi', async () => {
    await prisma.transaction.createMany({
      data: Array.from({ length: 5000 }, () => ({
        userId: ua.id,
        walletId: wa.id,
        categoryId: ca.id,
        type: 'EXPENSE',
        amount: 100,
        date: new Date(),
      })),
    });
    await get(a, '/dashboard');
    const timings = [];
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      const result = await get(a, '/dashboard');
      timings.push(performance.now() - start);
      expect(result.status).toBe(200);
    }
    timings.sort((a, b) => a - b);
    console.log(`Dashboard 5000 transaksi median: ${timings[2].toFixed(1)} ms`);
    mkdirSync('../.local', { recursive: true });
    writeFileSync(
      '../.local/benchmark.json',
      JSON.stringify({ transactions: 5000, medianMs: timings[2], samplesMs: timings }),
    );
    expect(timings[2]).toBeLessThan(2000);
  }, 15000);
  it('memvalidasi upload, CSRF, nominal dan logout', async () => {
    expect((await post(a, '/transactions', { amount: 1.5 })).status).toBe(422);
    expect(
      (await a.post('/api/groups').set('Origin', 'https://evil.example').send({ name: 'G' }))
        .status,
    ).toBe(403);
    expect(
      (await a.post('/api/uploads').attach('file', Buffer.from('fake'), 'fake.png')).status,
    ).toBe(422);
    // Valid 1x1 PNG upload authorization (IDOR protection) & bodyless DELETE
    const validPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex',
    );
    const up = await a.post('/api/uploads').attach('file', validPng, 'struk.png');
    expect(up.status).toBe(201);
    const uploadUrl = up.body.data.url;
    expect((await a.get(uploadUrl)).status).toBe(200);
    expect((await c.get(uploadUrl)).status).toBe(403);
    // Non-owner cannot attach another user's upload to their own group
    const cg = await post(c, '/groups', { name: 'Grup C' });
    const cMembers = (await get(c, `/groups/${cg.body.data.id}`)).body.data.members;
    const hijack = await post(c, `/groups/${cg.body.data.id}/bills`, {
      title: 'Coba ambil struk',
      paidByMemberId: cMembers[0].id,
      participantIds: [cMembers[0].id],
      splitMode: 'EQUAL',
      total: 10000,
      receiptUrl: uploadUrl,
    });
    expect(hijack.status).toBe(403);
    // Attach to shared group bill -> group member B can access, C still forbidden
    const payer = members.find((m) => m.userId === ua.id);
    const borrower = members.find((m) => m.userId === ub.id);
    const withReceipt = await post(a, `/groups/${gid}/bills`, {
      title: 'Tagihan berstruk',
      paidByMemberId: payer.id,
      participantIds: members.map((m) => m.id),
      splitMode: 'EXACT',
      total: 10000,
      amounts: Object.fromEntries(members.map((m) => [m.id, m.id === payer.id ? 10000 : 0])),
      receiptUrl: uploadUrl,
    });
    expect(withReceipt.status).toBe(201);
    expect((await b.get(uploadUrl)).status).toBe(200);
    expect((await c.get(uploadUrl)).status).toBe(403);
    // Rp0 share does not create a Rp0 personal transaction for borrower
    expect(
      await prisma.transaction.count({
        where: { userId: ub.id, billShare: { billId: withReceipt.body.data.id } },
      }),
    ).toBe(0);
    // Bodyless DELETE works cleanly without 415 and cleans up unused receipt
    expect((await a.delete(`/api/bills/${withReceipt.body.data.id}`)).status).toBe(200);
    expect((await a.get(uploadUrl)).status).toBe(403);
    // Settlement recorded by recipient A notifies payer B, not A herself
    const notifBeforeA = await prisma.notification.count({
      where: { userId: ua.id, type: 'SETTLEMENT_RECEIVED' },
    });
    const notifBeforeB = await prisma.notification.count({
      where: { userId: ub.id, type: 'SETTLEMENT_RECEIVED' },
    });
    const settleByRecipient = await post(a, `/groups/${gid}/settlements`, {
      fromMemberId: borrower.id,
      toMemberId: payer.id,
      amount: 5000,
    });
    expect(settleByRecipient.status).toBe(201);
    expect(
      await prisma.notification.count({ where: { userId: ua.id, type: 'SETTLEMENT_RECEIVED' } }),
    ).toBe(notifBeforeA);
    expect(
      await prisma.notification.count({ where: { userId: ub.id, type: 'SETTLEMENT_RECEIVED' } }),
    ).toBe(notifBeforeB + 1);
    expect((await a.delete(`/api/settlements/${settleByRecipient.body.data.id}`)).status).toBe(200);
    // Archived category with spending in period reports archived: true & pct: 0, and editing old tx note still works
    const customCat = await post(a, '/categories', {
      name: 'Sementara',
      type: 'EXPENSE',
      icon: '🎲',
      color: '#D9EC5B',
      budgetAmount: 50000,
    });
    expect(customCat.status).toBe(201);
    const tempTx = await post(a, '/transactions', {
      type: 'EXPENSE',
      walletId: wa.id,
      categoryId: customCat.body.data.id,
      amount: 10000,
      note: 'Awal',
    });
    expect(tempTx.status).toBe(201);
    expect(
      (await a.patch(`/api/categories/${customCat.body.data.id}`).send({ archived: true })).status,
    ).toBe(200);
    const summary = (await get(a, '/budgets/summary')).body.data;
    const archivedItem = summary.items.find((i) => i.categoryId === customCat.body.data.id);
    expect(archivedItem).toMatchObject({ archived: true, budget: 0, pct: 0, spent: 10000 });
    expect(
      (await a.patch(`/api/transactions/${tempTx.body.data.transaction.id}`).send({ note: 'Edit' }))
        .status,
    ).toBe(200);
    // Dev 127.0.0.1 origin is allowed in non-production
    expect(
      (
        await a
          .post('/api/groups')
          .set('Origin', 'http://127.0.0.1:5173')
          .send({ name: 'DevOrigin' })
      ).status,
    ).toBe(201);
    await post(c, '/auth/logout', {});
    expect((await get(c, '/auth/me')).status).toBe(401);
  });
});
