import { describe, it, expect } from 'vitest';
import { allocateByWeights, calculateShares } from '../src/lib/split.js';
import { simplifyDebts } from '../src/lib/debts.js';
import { getPeriod } from '../src/lib/period.js';
import { getMood, getScore } from '../src/lib/mood.js';
import { getSurvival } from '../src/lib/survival.js';
import { inviteCode } from '../src/lib/codes.js';
describe('Pembagian integer', () => {
  it('membagikan sisa sesuai urutan', () =>
    expect(allocateByWeights(10000, [1, 1, 1])).toEqual([3334, 3333, 3333]));
  it('menjaga total pada 200 kasus deterministik', () => {
    let seed = 42;
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    for (let k = 0; k < 200; k++) {
      const total = 1 + Math.floor(random() * 1000000);
      const weights = Array.from(
        { length: 1 + Math.floor(random() * 8) },
        () => 1 + Math.floor(random() * 100),
      );
      const result = allocateByWeights(total, weights);
      expect(result.reduce((a, b) => a + b, 0)).toBe(total);
      expect(result.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    }
  });
  it.each([1000, -1000])('membagi biaya item %s', (extra) => {
    const r = calculateShares({
      participantIds: ['a', 'b'],
      paidByMemberId: 'b',
      splitMode: 'ITEMIZED',
      items: [
        { price: 10000, qty: 2, assigneeIds: ['a', 'b'] },
        { price: 5000, qty: 1, assigneeIds: ['a'] },
      ],
      extraAmount: extra,
    });
    expect(r.shares.reduce((a, b) => a + b.amount, 0)).toBe(25000 + extra);
  });
  it('menolak item kosong, persentase dan nominal tidak cocok', () => {
    expect(() =>
      calculateShares({
        participantIds: ['a'],
        splitMode: 'ITEMIZED',
        items: [{ price: 100, qty: 1, assigneeIds: [] }],
      }),
    ).toThrow();
    expect(() =>
      calculateShares({
        participantIds: ['a'],
        splitMode: 'PERCENT',
        total: 100,
        percents: { a: 9999 },
      }),
    ).toThrow('PERCENT_MISMATCH');
    expect(() =>
      calculateShares({
        participantIds: ['a'],
        splitMode: 'EXACT',
        total: 100,
        amounts: { a: 99 },
      }),
    ).toThrow('SHARES_MISMATCH');
  });
  it('penalang mendapat sisa pertama', () =>
    expect(
      calculateShares({
        participantIds: ['a', 'b', 'c'],
        paidByMemberId: 'c',
        splitMode: 'EQUAL',
        total: 10000,
      }).shares[0],
    ).toEqual({ memberId: 'c', amount: 3334 }));
});
describe('Utang', () => {
  it('menyederhanakan A B C', () =>
    expect(simplifyDebts({ a: -50000, b: 0, c: 50000 })).toEqual([
      { from: 'a', to: 'c', amount: 50000 },
    ]));
  it('menyeimbangkan seluruh saldo', () => {
    for (let i = 1; i < 100; i++) {
      const nets = { a: -i * 31, b: -i * 17, c: i * 23, d: i * 25 };
      const positive = Object.values(nets)
        .filter((n) => n > 0)
        .reduce((a, b) => a + b, 0);
      const transfers = simplifyDebts(nets);
      expect(transfers.length).toBeLessThanOrEqual(3);
      expect(transfers.reduce((n, t) => n + t.amount, 0)).toBe(positive);
      for (const t of transfers) {
        nets[t.from] += t.amount;
        nets[t.to] -= t.amount;
      }
      expect(Object.values(nets).every((n) => n === 0)).toBe(true);
    }
  });
});
describe('Periode', () => {
  it.each([
    [5, '2026-11-06', '2026-11-05', '2026-12-04'],
    [5, '2026-11-03', '2026-10-05', '2026-11-04'],
    [5, '2026-11-05', '2026-11-05', '2026-12-04'],
    [28, '2025-02-28', '2025-02-28', '2025-03-27'],
    [28, '2024-02-28', '2024-02-28', '2024-03-27'],
    [20, '2026-01-01', '2025-12-20', '2026-01-19'],
  ])('%s %s', (payday, date, start, end) => {
    expect(getPeriod(payday, date)).toMatchObject({ start, end });
  });
});
describe('Mood & skor', () => {
  it.each([
    [0, 'NONE'],
    [50, 'SAVING'],
    [100, 'SAFE'],
    [130, 'WARN'],
    [180, 'CRITICAL'],
    [181, 'BROKE'],
  ])('ambang %s', (spent, status) => expect(getMood(spent, 100)).toBe(status));
  it.each([
    [70, 10],
    [100, 7],
    [160, 0],
  ])('skor %s', (spent, value) => expect(getScore(spent, 1000, 3, 30).value).toBe(value));
});
describe('Bertahan', () => {
  const period = getPeriod(5, '2026-11-06');
  it('belum ada data', () => expect(getSurvival(10000, 0, period)).toBeNull());
  it('saldo cukup dan kurang', () => {
    expect(getSurvival(1000000, 20000, period, '2026-11-06')).toMatchObject({
      enough: true,
      safeDailyLimit: 34482,
    });
    expect(getSurvival(10000, 20000, period, '2026-11-06')).toMatchObject({
      enough: false,
      survivalDays: 1,
    });
  });
});
describe('Kode undangan', () => {
  it('menghasilkan 6 karakter valid termasuk angka 9', () => {
    const seen = new Set();
    for (let i = 0; i < 400; i++) {
      const code = inviteCode();
      expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
      for (const ch of code) seen.add(ch);
    }
    expect(seen.has('9')).toBe(true);
  });
});
