import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../../db/prisma.js';
import { asyncHandler as ah, ok, fail } from '../../lib/errors.js';
import { inviteCode } from '../../lib/codes.js';
import { validate, z, name, money, date } from '../../middleware/validate.js';
import { today, dbDate } from '../../lib/period.js';
import { canAccessUpload, extractUploadFilename, cleanupUnusedUploads } from '../../lib/uploads.js';
import { membership, groupState, saveBill, lockGroup } from './service.js';

export const groupRoutes = Router();

const joinLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak percobaan gabung grup. Coba lagi nanti.',
    },
  },
});

const groupInput = z.object({ name, emoji: z.string().min(1).max(16).default('🏠') });

groupRoutes.get(
  '/groups',
  ah(async (req, res) => {
    const memberships = await prisma.groupMember.findMany({
      where: { userId: req.user.id, removedAt: null },
    });
    const groups = await Promise.all(
      memberships.map(async (m) => {
        const state = await groupState(m.groupId);
        return {
          ...state.group,
          memberCount: state.members.filter((member) => !member.removedAt).length,
          myNet: state.nets[m.id],
        };
      }),
    );
    ok(res, groups);
  }),
);

groupRoutes.post(
  '/groups',
  validate(groupInput),
  ah(async (req, res) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const group = await prisma.group.create({
          data: {
            ...req.body,
            inviteCode: inviteCode(),
            members: { create: { userId: req.user.id, displayName: req.user.name, role: 'OWNER' } },
          },
        });
        return ok(res, group, 201);
      } catch (err) {
        if (err.code === 'P2002' && attempt < 4) continue;
        throw err;
      }
    }
  }),
);

groupRoutes.post(
  '/groups/join',
  joinLimit,
  validate(
    z.object({ inviteCode: z.string().trim().toUpperCase().length(6, 'Kode harus 6 karakter.') }),
  ),
  ah(async (req, res) => {
    const group = await prisma.$transaction(async (tx) => {
      const g = await tx.group.findUnique({ where: { inviteCode: req.body.inviteCode } });
      if (!g) fail('Kode undangan tidak ditemukan.', 'NOT_FOUND', 404);
      await lockGroup(tx, g.id);
      const locked = await tx.group.findUnique({ where: { id: g.id } });
      if (!locked) fail('Kode undangan tidak ditemukan.', 'NOT_FOUND', 404);
      const existing = await tx.groupMember.findUnique({
        where: { groupId_userId: { groupId: locked.id, userId: req.user.id } },
      });
      if (existing && !existing.removedAt) return locked;
      await tx.groupMember.upsert({
        where: { groupId_userId: { groupId: locked.id, userId: req.user.id } },
        create: { groupId: locked.id, userId: req.user.id, displayName: req.user.name },
        update: { removedAt: null, displayName: req.user.name },
      });
      return locked;
    });
    ok(res, group);
  }),
);

groupRoutes.get(
  '/groups/:id',
  ah(async (req, res) => {
    await membership(req.params.id, req.user.id);
    ok(res, await groupState(req.params.id));
  }),
);

groupRoutes.patch(
  '/groups/:id',
  validate(groupInput.partial()),
  ah(async (req, res) => {
    const m = await membership(req.params.id, req.user.id);
    if (m.role !== 'OWNER') fail('Hanya pemilik yang bisa mengubah grup.', 'FORBIDDEN', 403);
    ok(res, await prisma.group.update({ where: { id: req.params.id }, data: req.body }));
  }),
);

groupRoutes.delete(
  '/groups/:id',
  ah(async (req, res) => {
    const cleanupUrls = [];
    await prisma.$transaction(async (tx) => {
      await lockGroup(tx, req.params.id);
      const m = await membership(req.params.id, req.user.id, tx);
      if (m.role !== 'OWNER') fail('Hanya pemilik yang bisa menghapus grup.', 'FORBIDDEN', 403);
      const state = await groupState(req.params.id, tx);
      if (Object.values(state.nets).some((n) => n !== 0))
        fail('Lunasi semua saldo sebelum menghapus grup.');
      const allBills = await tx.bill.findMany({
        where: { groupId: req.params.id, receiptUrl: { not: null } },
        select: { receiptUrl: true },
      });
      cleanupUrls.push(
        ...allBills.map((b) => b.receiptUrl),
        ...state.settlements.map((s) => s.proofUrl),
      );
      await tx.bill.deleteMany({ where: { groupId: req.params.id } });
      await tx.settlement.deleteMany({ where: { groupId: req.params.id } });
      await tx.group.delete({ where: { id: req.params.id } });
    });
    await cleanupUnusedUploads(cleanupUrls);
    ok(res, { success: true });
  }),
);

groupRoutes.post(
  '/groups/:id/members',
  validate(z.object({ displayName: name })),
  ah(async (req, res) => {
    await membership(req.params.id, req.user.id);
    ok(
      res,
      await prisma.groupMember.create({
        data: { groupId: req.params.id, displayName: req.body.displayName },
      }),
      201,
    );
  }),
);

async function removeMember(req, targetId) {
  await prisma.$transaction(async (tx) => {
    await lockGroup(tx, req.params.id);
    const me = await membership(req.params.id, req.user.id, tx);
    const state = await groupState(req.params.id, tx);
    const target = state.members.find((m) => m.id === (targetId || me.id) && !m.removedAt);
    if (!target) fail('Anggota tidak ditemukan.', 'NOT_FOUND', 404);
    if (me.role !== 'OWNER' && target.id !== me.id)
      fail('Kamu hanya dapat keluar sendiri.', 'FORBIDDEN', 403);
    if (target.role === 'OWNER')
      fail('Pemilik tidak bisa keluar. Hapus grup setelah semua saldo lunas.');
    if (state.nets[target.id] !== 0) fail('Saldo anggota harus lunas dahulu.');
    const unsettled = state.bills.some(
      (b) =>
        (b.paidById === target.id || b.shares.some((s) => s.memberId === target.id)) &&
        (state.nets[b.paidById] !== 0 || b.shares.some((s) => state.nets[s.memberId] !== 0)),
    );
    if (unsettled) fail('Anggota masih terkait tagihan yang belum selesai.');
    await tx.groupMember.update({ where: { id: target.id }, data: { removedAt: new Date() } });
  });
}

groupRoutes.delete(
  '/groups/:id/members/:memberId',
  ah(async (req, res) => {
    await removeMember(req, req.params.memberId);
    ok(res, { success: true });
  }),
);

groupRoutes.post(
  '/groups/:id/leave',
  ah(async (req, res) => {
    await removeMember(req);
    ok(res, { success: true });
  }),
);

const proof = z
  .string()
  .regex(/^\/uploads\/[a-f0-9-]+\.(jpg|png|webp)$/)
  .nullable()
  .optional();

const billFields = z.object({
  title: name,
  date: date.default(today),
  paidByMemberId: z.string(),
  categoryName: name.default('Lainnya'),
  note: z.string().max(200).default(''),
  receiptUrl: proof,
  splitMode: z.enum(['EQUAL', 'ITEMIZED', 'PERCENT', 'EXACT']),
  participantIds: z.array(z.string()).min(1).max(100),
  total: money.optional(),
  extraAmount: z.number().int().min(-999999999).max(999999999).default(0),
  items: z
    .array(
      z.object({
        name,
        price: money,
        qty: z.number().int().min(1).max(1000),
        assigneeIds: z.array(z.string()).min(1),
      }),
    )
    .max(100)
    .optional(),
  percents: z.record(z.number().int().min(0).max(10000)).optional(),
  amounts: z.record(z.number().int().min(0).max(999999999)).optional(),
});

// Ignore fields from inactive split modes when a wizard switches modes.
const billSchema = z.preprocess((value) => {
  if (!value || typeof value !== 'object') return value;
  const data = { ...value };
  if (data.splitMode === 'ITEMIZED') delete data.total;
  else {
    delete data.items;
    delete data.extraAmount;
  }
  if (data.splitMode !== 'PERCENT') delete data.percents;
  if (data.splitMode !== 'EXACT') delete data.amounts;
  return data;
}, billFields);

groupRoutes.get(
  '/groups/:id/bills',
  ah(async (req, res) => {
    await membership(req.params.id, req.user.id);
    const page = z.coerce.number().int().min(1).default(1).parse(req.query.page);
    const where = { groupId: req.params.id, deletedAt: null };
    const [data, total] = await Promise.all([
      prisma.bill.findMany({
        where,
        include: { shares: true, paidBy: true },
        orderBy: { date: 'desc' },
        skip: (page - 1) * 20,
        take: 20,
      }),
      prisma.bill.count({ where }),
    ]);
    res.json({ data, meta: { page, limit: 20, total } });
  }),
);

groupRoutes.post(
  '/groups/:id/bills',
  validate(billSchema),
  ah(async (req, res) =>
    ok(
      res,
      await prisma.$transaction((tx) => saveBill(tx, req.params.id, req.user.id, req.body), {
        timeout: 15000,
      }),
      201,
    ),
  ),
);

async function accessBill(id, userId) {
  const b = await prisma.bill.findFirst({
    where: { id, deletedAt: null },
    include: {
      paidBy: true,
      shares: { include: { member: true } },
      items: { include: { assignees: true } },
    },
  });
  if (!b) fail('Tagihan tidak ditemukan.', 'NOT_FOUND', 404);
  await membership(b.groupId, userId);
  return b;
}

groupRoutes.get(
  '/bills/:id',
  ah(async (req, res) => ok(res, await accessBill(req.params.id, req.user.id))),
);

groupRoutes.patch(
  '/bills/:id',
  validate(billSchema),
  ah(async (req, res) => {
    const b = await accessBill(req.params.id, req.user.id);
    const cleanupUrls = [];
    const updated = await prisma.$transaction(
      (tx) => saveBill(tx, b.groupId, req.user.id, req.body, b.id, cleanupUrls),
      { timeout: 15000 },
    );
    await cleanupUnusedUploads(cleanupUrls);
    ok(res, updated);
  }),
);

groupRoutes.delete(
  '/bills/:id',
  ah(async (req, res) => {
    const b = await accessBill(req.params.id, req.user.id);
    let receiptToClean = null;
    await prisma.$transaction(async (tx) => {
      await lockGroup(tx, b.groupId);
      const current = await tx.bill.findFirst({ where: { id: b.id, deletedAt: null } });
      if (!current) fail('Tagihan tidak ditemukan.', 'NOT_FOUND', 404);
      const me = await membership(b.groupId, req.user.id, tx);
      if (me.id !== current.createdById)
        fail('Hanya pembuat yang bisa menghapus tagihan.', 'FORBIDDEN', 403);
      receiptToClean = current.receiptUrl;
      await tx.transaction.deleteMany({ where: { billShare: { billId: current.id } } });
      await tx.bill.update({ where: { id: current.id }, data: { deletedAt: new Date() } });
    });
    if (receiptToClean) await cleanupUnusedUploads([receiptToClean]);
    ok(res, { success: true });
  }),
);

groupRoutes.get(
  '/groups/:id/settlements',
  ah(async (req, res) => {
    await membership(req.params.id, req.user.id);
    ok(res, (await groupState(req.params.id)).settlements);
  }),
);

groupRoutes.post(
  '/groups/:id/settlements',
  validate(
    z.object({
      fromMemberId: z.string(),
      toMemberId: z.string(),
      amount: money,
      date: date.default(today),
      note: z.string().max(200).default(''),
      proofUrl: proof,
    }),
  ),
  ah(async (req, res) =>
    ok(
      res,
      await prisma.$transaction(async (tx) => {
        await lockGroup(tx, req.params.id);
        const me = await membership(req.params.id, req.user.id, tx);
        const d = req.body;
        if (d.fromMemberId === d.toMemberId) fail('Pengirim dan penerima harus berbeda.');
        if (d.proofUrl) {
          const filename = extractUploadFilename(d.proofUrl);
          if (!filename || !(await canAccessUpload(filename, req.user.id, tx)))
            fail('Bukti pelunasan tidak dapat digunakan.', 'FORBIDDEN', 403);
        }
        const members = await tx.groupMember.findMany({
          where: {
            groupId: req.params.id,
            id: { in: [d.fromMemberId, d.toMemberId] },
            removedAt: null,
          },
        });
        if (members.length !== 2) fail('Pilih dua anggota aktif dalam grup.');
        const row = await tx.settlement.create({
          data: { ...d, date: dbDate(d.date), groupId: req.params.id, createdById: me.id },
        });
        const payer = members.find((m) => m.id === d.fromMemberId);
        const recipient = members.find((m) => m.id === d.toMemberId);
        const notifyTargets = [recipient, payer].filter(
          (m, idx, arr) =>
            m?.userId &&
            m.userId !== req.user.id &&
            arr.findIndex((x) => x?.userId === m.userId) === idx,
        );
        for (const target of notifyTargets) {
          await tx.notification.create({
            data: {
              userId: target.userId,
              type: 'SETTLEMENT_RECEIVED',
              title: 'Pelunasan dicatat',
              body: `${payer.displayName} → ${recipient.displayName} sebesar Rp${d.amount.toLocaleString('id-ID')} dicatat di grupmu.`,
              data: { groupId: req.params.id },
            },
          });
        }
        return row;
      }),
      201,
    ),
  ),
);

groupRoutes.delete(
  '/settlements/:id',
  ah(async (req, res) => {
    const initial = await prisma.settlement.findUnique({ where: { id: req.params.id } });
    if (!initial) fail('Pelunasan tidak ditemukan.', 'NOT_FOUND', 404);
    let proofToClean = null;
    await prisma.$transaction(async (tx) => {
      await lockGroup(tx, initial.groupId);
      const s = await tx.settlement.findUnique({ where: { id: req.params.id } });
      if (!s) fail('Pelunasan tidak ditemukan.', 'NOT_FOUND', 404);
      const me = await membership(s.groupId, req.user.id, tx);
      if (me.id !== s.createdById || Date.now() - s.createdAt.getTime() > 86400000)
        fail('Hanya pencatat yang dapat menghapus dalam 24 jam.', 'FORBIDDEN', 403);
      proofToClean = s.proofUrl;
      await tx.settlement.delete({ where: { id: s.id } });
    });
    if (proofToClean) await cleanupUnusedUploads([proofToClean]);
    ok(res, { success: true });
  }),
);

groupRoutes.post(
  '/groups/:id/remind',
  validate(z.object({ memberId: z.string() })),
  ah(async (req, res) =>
    ok(
      res,
      await prisma.$transaction(async (tx) => {
        await lockGroup(tx, req.params.id);
        const me = await membership(req.params.id, req.user.id, tx);
        const state = await groupState(req.params.id, tx);
        const member = state.members.find((m) => m.id === req.body.memberId && !m.removedAt);
        if (!member || state.nets[member.id] >= 0 || member.id === me.id)
          fail('Anggota ini tidak memiliki utang yang bisa diingatkan.');
        const text = `Hai ${member.displayName}, jangan lupa patungan ${state.group.name} sebesar Rp${Math.abs(state.nets[member.id]).toLocaleString('id-ID')}, ya. Terima kasih!`;
        if (!member.userId) return { text, guest: true };
        const key = `${me.id}:${member.id}`;
        if (
          await tx.notification.findFirst({
            where: {
              userId: member.userId,
              type: 'REMINDER',
              createdAt: { gte: new Date(Date.now() - 86400000) },
              data: { path: ['key'], equals: key },
            },
          })
        )
          fail('Pengingat sudah dikirim. Coba lagi setelah 24 jam.', 'RATE_LIMITED', 429);
        await tx.notification.create({
          data: {
            userId: member.userId,
            type: 'REMINDER',
            title: 'Pengingat patungan',
            body: text,
            data: { key, groupId: req.params.id },
          },
        });
        return { text, guest: false };
      }),
    ),
  ),
);
