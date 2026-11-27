import { Router } from 'express';
import { prisma } from '../../db/prisma.js';
import { asyncHandler as ah, ok, fail } from '../../lib/errors.js';
import { validate, z, name, money, nonnegative, date } from '../../middleware/validate.js';
import { today, dbDate, dateOnly } from '../../lib/period.js';
import {
  own,
  lockUser,
  walletBalances,
  budgetSummary,
  budgetAlerts,
  validateReferences,
} from './service.js';
export const financeRoutes = Router();
const walletSchema = z.object({
  name,
  type: z.enum(['CASH', 'BANK', 'EWALLET']),
  initialBalance: nonnegative.default(0),
  isDefault: z.boolean().default(false),
});
financeRoutes.get(
  '/wallets',
  ah(async (req, res) => ok(res, await walletBalances(req.user.id))),
);
financeRoutes.post(
  '/wallets',
  validate(walletSchema),
  ah(async (req, res) =>
    ok(
      res,
      await prisma.$transaction(async (tx) => {
        await lockUser(tx, req.user.id);
        if (req.body.isDefault)
          await tx.wallet.updateMany({
            where: { userId: req.user.id },
            data: { isDefault: false },
          });
        return tx.wallet.create({ data: { ...req.body, userId: req.user.id } });
      }),
      201,
    ),
  ),
);
financeRoutes.patch(
  '/wallets/:id',
  validate(walletSchema.partial().extend({ archived: z.boolean().optional() })),
  ah(async (req, res) =>
    ok(
      res,
      await prisma.$transaction(async (tx) => {
        await lockUser(tx, req.user.id);
        const old = await own(tx, 'wallet', req.params.id, req.user.id);
        const { archived, ...data } = req.body;
        if (data.isDefault && archived) fail('Dompet default tidak boleh diarsipkan.');
        if ((archived === true || data.isDefault === false) && old.isDefault)
          fail('Pilih dompet default lain terlebih dahulu.');
        if (data.isDefault && old.archivedAt && archived !== false)
          fail('Pulihkan dompet sebelum menjadikannya default.');
        if (data.isDefault)
          await tx.wallet.updateMany({
            where: { userId: req.user.id },
            data: { isDefault: false },
          });
        return tx.wallet.update({
          where: { id: old.id },
          data: {
            ...data,
            ...(archived !== undefined ? { archivedAt: archived ? new Date() : null } : {}),
          },
        });
      }),
    ),
  ),
);
financeRoutes.delete(
  '/wallets/:id',
  ah(async (req, res) => {
    await prisma.$transaction(async (tx) => {
      await lockUser(tx, req.user.id);
      const w = await own(tx, 'wallet', req.params.id, req.user.id);
      if (w.isDefault) fail('Dompet default tidak bisa dihapus.');
      if (await tx.transaction.count({ where: { walletId: w.id } }))
        fail('Dompet memiliki transaksi. Gunakan arsip.', 'CONFLICT', 409);
      await tx.wallet.delete({ where: { id: w.id } });
    });
    ok(res, { success: true });
  }),
);
const categorySchema = z.object({
  name,
  type: z.enum(['INCOME', 'EXPENSE']),
  icon: z.string().min(1).max(16),
  color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  budgetAmount: nonnegative.default(0),
});
financeRoutes.get(
  '/categories',
  ah(async (req, res) =>
    ok(
      res,
      await prisma.category.findMany({
        where: {
          userId: req.user.id,
          ...(['INCOME', 'EXPENSE'].includes(req.query.type) ? { type: req.query.type } : {}),
        },
        orderBy: { sortOrder: 'asc' },
      }),
    ),
  ),
);
financeRoutes.post(
  '/categories',
  validate(categorySchema),
  ah(async (req, res) => {
    if (req.body.type === 'INCOME' && req.body.budgetAmount)
      fail('Budget hanya untuk pengeluaran.');
    ok(res, await prisma.category.create({ data: { ...req.body, userId: req.user.id } }), 201);
  }),
);
financeRoutes.patch(
  '/categories/:id',
  validate(categorySchema.partial().extend({ archived: z.boolean().optional() })),
  ah(async (req, res) =>
    ok(
      res,
      await prisma.$transaction(async (tx) => {
        await lockUser(tx, req.user.id);
        const old = await own(tx, 'category', req.params.id, req.user.id);
        const { archived, ...data } = req.body;
        if (
          data.type &&
          data.type !== old.type &&
          (await tx.transaction.count({ where: { categoryId: old.id } }))
        )
          fail('Jenis kategori yang sudah digunakan tidak bisa diubah.');
        if ((data.type || old.type) === 'INCOME' && (data.budgetAmount ?? old.budgetAmount))
          fail('Budget hanya untuk pengeluaran.');
        return tx.category.update({
          where: { id: old.id },
          data: {
            ...data,
            ...(archived !== undefined ? { archivedAt: archived ? new Date() : null } : {}),
          },
        });
      }),
    ),
  ),
);
financeRoutes.delete(
  '/categories/:id',
  ah(async (req, res) => {
    await prisma.$transaction(async (tx) => {
      await lockUser(tx, req.user.id);
      const c = await own(tx, 'category', req.params.id, req.user.id);
      if (await tx.transaction.count({ where: { categoryId: c.id } }))
        fail('Kategori memiliki transaksi. Gunakan arsip.', 'CONFLICT', 409);
      await tx.category.delete({ where: { id: c.id } });
    });
    ok(res, { success: true });
  }),
);
const txSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: money,
  walletId: z.string(),
  categoryId: z.string(),
  date: date.default(today),
  note: z.string().max(200, 'Catatan maksimal 200 karakter.').default(''),
});
const includes = { category: true, wallet: true };
const filters = (req) => {
  const q = z
    .object({
      from: z.string().date().optional(),
      to: z.string().date().optional(),
      type: z.enum(['INCOME', 'EXPENSE']).optional(),
      categoryId: z.string().optional(),
      walletId: z.string().optional(),
      q: z.string().max(200).optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
    })
    .parse(req.query);
  const where = {
    userId: req.user.id,
    ...(q.from || q.to
      ? {
          date: {
            ...(q.from ? { gte: dbDate(q.from) } : {}),
            ...(q.to ? { lte: dbDate(q.to) } : {}),
          },
        }
      : {}),
  };
  for (const key of ['type', 'categoryId', 'walletId']) if (q[key]) where[key] = q[key];
  if (q.q) where.note = { contains: q.q, mode: 'insensitive' };
  return { q, where };
};
financeRoutes.get(
  '/transactions/export.csv',
  ah(async (req, res) => {
    const { where } = filters(req);
    const rows = await prisma.transaction.findMany({
      where,
      include: includes,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 50000,
    });
    const cell = (v) =>
      '"' +
      String(v)
        .replace(/^([\s]*[=+@\-]|[\t\r\n])/, "'$&")
        .replaceAll('"', '""') +
      '"';
    const csv =
      '\uFEFFtanggal,tipe,kategori,dompet,nominal,catatan\r\n' +
      rows
        .map((t) =>
          [
            dateOnly(t.date),
            t.type === 'EXPENSE' ? 'Pengeluaran' : 'Pemasukan',
            t.category.name,
            t.wallet.name,
            t.amount,
            t.note,
          ]
            .map(cell)
            .join(','),
        )
        .join('\r\n');
    res.type('text/csv; charset=utf-8').attachment('kaskos-transaksi.csv').send(csv);
  }),
);
financeRoutes.get(
  '/transactions',
  ah(async (req, res) => {
    const { q, where } = filters(req);
    const [data, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: includes,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.transaction.count({ where }),
    ]);
    res.json({ data, meta: { page: q.page, limit: q.limit, total } });
  }),
);
financeRoutes.post(
  '/transactions',
  validate(txSchema),
  ah(async (req, res) =>
    ok(
      res,
      await prisma.$transaction(async (tx) => {
        await lockUser(tx, req.user.id);
        await validateReferences(tx, req.user.id, req.body);
        const transaction = await tx.transaction.create({
          data: { ...req.body, userId: req.user.id, date: dbDate(req.body.date) },
          include: includes,
        });
        const alerts = await budgetAlerts(tx, req.user, req.body.categoryId);
        return { transaction, alerts };
      }),
      201,
    ),
  ),
);
financeRoutes.get(
  '/transactions/:id',
  ah(async (req, res) => {
    await own(prisma, 'transaction', req.params.id, req.user.id);
    ok(
      res,
      await prisma.transaction.findUnique({ where: { id: req.params.id }, include: includes }),
    );
  }),
);
financeRoutes.patch(
  '/transactions/:id',
  validate(txSchema.partial()),
  ah(async (req, res) =>
    ok(
      res,
      await prisma.$transaction(async (tx) => {
        await lockUser(tx, req.user.id);
        const old = await own(tx, 'transaction', req.params.id, req.user.id);
        if (old.billShareId && ['type', 'amount', 'date'].some((k) => k in req.body))
          fail('Nominal dan tanggal porsi split bill diubah dari tagihan.');
        const data = { ...old, ...req.body };
        await validateReferences(tx, req.user.id, data, old);
        const row = await tx.transaction.update({
          where: { id: old.id },
          data: { ...req.body, ...(req.body.date ? { date: dbDate(req.body.date) } : {}) },
          include: includes,
        });
        const alerts = await budgetAlerts(tx, req.user, row.categoryId);
        return { ...row, alerts };
      }),
    ),
  ),
);
financeRoutes.delete(
  '/transactions/:id',
  ah(async (req, res) => {
    await prisma.$transaction(async (tx) => {
      await lockUser(tx, req.user.id);
      await own(tx, 'transaction', req.params.id, req.user.id);
      await tx.transaction.delete({ where: { id: req.params.id } });
    });
    ok(res, { success: true });
  }),
);
financeRoutes.get(
  '/budgets/summary',
  ah(async (req, res) => ok(res, await budgetSummary(req.user))),
);
financeRoutes.put(
  '/budgets',
  validate(
    z.object({
      items: z.array(z.object({ categoryId: z.string(), budgetAmount: nonnegative })).max(100),
    }),
  ),
  ah(async (req, res) => {
    await prisma.$transaction(async (tx) => {
      await lockUser(tx, req.user.id);
      for (const item of req.body.items) {
        const c = await own(tx, 'category', item.categoryId, req.user.id);
        if (c.type !== 'EXPENSE' || c.archivedAt) fail('Pilih kategori pengeluaran aktif.');
        await tx.category.update({
          where: { id: c.id },
          data: { budgetAmount: item.budgetAmount },
        });
      }
    });
    ok(res, await budgetSummary(req.user));
  }),
);
