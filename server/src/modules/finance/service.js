import { prisma } from '../../db/prisma.js';
import { getPeriod, dbDate } from '../../lib/period.js';
import { fail } from '../../lib/errors.js';

export const lockUser = (tx, id) => tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;

export async function own(db, table, id, userId) {
  const row = await db[table].findFirst({ where: { id, userId } });
  if (!row) fail('Data tidak ditemukan.', 'NOT_FOUND', 404);
  return row;
}

export async function walletBalances(userId, db = prisma) {
  const [wallets, totals] = await Promise.all([
    db.wallet.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    }),
    db.transaction.groupBy({ by: ['walletId', 'type'], where: { userId }, _sum: { amount: true } }),
  ]);
  return wallets.map((w) => ({
    ...w,
    balance:
      w.initialBalance +
      totals
        .filter((t) => t.walletId === w.id)
        .reduce((n, t) => n + (t.type === 'INCOME' ? 1 : -1) * (t._sum.amount || 0), 0),
  }));
}

export async function budgetSummary(user, db = prisma) {
  const period = getPeriod(user.payday);
  const [categories, totals] = await Promise.all([
    db.category.findMany({
      where: { userId: user.id, type: 'EXPENSE' },
      orderBy: { sortOrder: 'asc' },
    }),
    db.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId: user.id,
        type: 'EXPENSE',
        date: { gte: dbDate(period.start), lte: dbDate(period.end) },
      },
      _sum: { amount: true },
    }),
  ]);
  const items = categories
    .filter(
      (c) => !c.archivedAt || totals.some((t) => t.categoryId === c.id && (t._sum.amount || 0) > 0),
    )
    .map((c) => {
      const spent = totals.find((t) => t.categoryId === c.id)?._sum.amount || 0;
      const archived = Boolean(c.archivedAt);
      const budget = archived ? 0 : c.budgetAmount;
      return {
        categoryId: c.id,
        name: c.name,
        icon: c.icon,
        color: c.color,
        archived,
        budget,
        spent,
        pct: budget ? (spent / budget) * 100 : 0,
      };
    });
  return {
    period,
    items,
    totalBudget: items.reduce((n, c) => n + c.budget, 0),
    totalSpent: totals.reduce((n, t) => n + (t._sum.amount || 0), 0),
  };
}

export async function budgetAlerts(tx, user, categoryId) {
  const c = await own(tx, 'category', categoryId, user.id);
  if (c.type !== 'EXPENSE' || c.archivedAt || !c.budgetAmount) return [];
  const p = getPeriod(user.payday);
  const total = await tx.transaction.aggregate({
    where: { userId: user.id, categoryId, date: { gte: dbDate(p.start), lte: dbDate(p.end) } },
    _sum: { amount: true },
  });
  const alerts = [];
  for (const threshold of [80, 100]) {
    if ((total._sum.amount || 0) < (c.budgetAmount * threshold) / 100) continue;
    const key = `${c.id}:${p.start}:${threshold}`;
    if (
      await tx.notification.findFirst({
        where: { userId: user.id, type: 'BUDGET_WARNING', data: { path: ['key'], equals: key } },
      })
    )
      continue;
    await tx.notification.create({
      data: {
        userId: user.id,
        type: 'BUDGET_WARNING',
        title: `Budget ${c.name} mencapai ${threshold}%`,
        body: 'Cek pengeluaranmu agar kiriman tetap cukup.',
        data: { key, categoryId, threshold },
      },
    });
    alerts.push({ categoryId, categoryName: c.name, threshold });
  }
  return alerts;
}

export async function validateReferences(db, userId, data, existing = null) {
  const [wallet, category] = await Promise.all([
    own(db, 'wallet', data.walletId, userId),
    own(db, 'category', data.categoryId, userId),
  ]);
  const walletChanged = !existing || data.walletId !== existing.walletId;
  const categoryChanged = !existing || data.categoryId !== existing.categoryId;
  if ((walletChanged && wallet.archivedAt) || (categoryChanged && category.archivedAt))
    fail('Dompet atau kategori sudah diarsipkan.');
  if (category.type !== data.type) fail('Kategori tidak sesuai jenis transaksi.');
}
