import { Router } from 'express';
import { prisma } from '../../db/prisma.js';
import { asyncHandler as ah, ok } from '../../lib/errors.js';
import { safeUser } from '../../lib/defaults.js';
import { today, dayjs, dbDate, dateOnly } from '../../lib/period.js';
import { getMood, getScore } from '../../lib/mood.js';
import { getSurvival } from '../../lib/survival.js';
import { rupiah } from '../../lib/money.js';
import { walletBalances, budgetSummary } from '../finance/service.js';
import { groupNets, simplifyDebts } from '../../lib/debts.js';
import { z } from '../../middleware/validate.js';
export const analyticsRoutes = Router();
analyticsRoutes.get(
  '/dashboard',
  ah(async (req, res) => {
    const now = today(),
      user = req.user;
    const [wallets, budget, recent, recentExpense, recentIncome, recentSplit, daily, top, groups] =
      await Promise.all([
        walletBalances(user.id),
        budgetSummary(user),
        prisma.transaction.findMany({
          where: { userId: user.id },
          include: { wallet: true, category: true },
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          take: 10,
        }),
        prisma.transaction.findMany({
          where: { userId: user.id, type: 'EXPENSE' },
          include: { wallet: true, category: true },
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          take: 4,
        }),
        prisma.transaction.findMany({
          where: { userId: user.id, type: 'INCOME' },
          include: { wallet: true, category: true },
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          take: 4,
        }),
        prisma.transaction.findMany({
          where: { userId: user.id, billShareId: { not: null } },
          include: { wallet: true, category: true },
          orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
          take: 4,
        }),
        prisma.transaction.groupBy({
          by: ['date'],
          where: {
            userId: user.id,
            type: 'EXPENSE',
            date: {
              gte: dbDate(dayjs.utc(now).subtract(13, 'day').format('YYYY-MM-DD')),
              lte: dbDate(now),
            },
          },
          _sum: { amount: true },
        }),
        prisma.transaction.groupBy({
          by: ['categoryId'],
          where: {
            userId: user.id,
            type: 'EXPENSE',
            amount: { gt: 0 },
            date: {
              gte: dbDate(dayjs.utc(now).subtract(29, 'day').format('YYYY-MM-DD')),
              lte: dbDate(now),
            },
          },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
        }),
        prisma.group.findMany({
          where: { members: { some: { userId: user.id, removedAt: null } } },
          include: {
            members: true,
            bills: { where: { deletedAt: null }, include: { shares: true } },
            settlements: true,
          },
        }),
      ]);
    const totalBalance = wallets.filter((w) => !w.archivedAt).reduce((n, w) => n + w.balance, 0),
      p = budget.period;
    const byDate = Object.fromEntries(daily.map((d) => [dateOnly(d.date), d._sum.amount || 0]));
    const windowStart = dayjs
      .utc(now)
      .subtract(Math.min(7, p.elapsedDays) - 1, 'day')
      .format('YYYY-MM-DD');
    const spentWindow = daily
      .filter((d) => dateOnly(d.date) >= windowStart)
      .reduce((n, d) => n + (d._sum.amount || 0), 0);
    const survival = getSurvival(totalBalance, spentWindow, p, now);
    const allowance = (budget.totalBudget || user.monthlyAllowance) / p.periodDays;
    const mood = (d) => ({
      date: d,
      weekday: dayjs.utc(d).format('ddd'),
      spent: byDate[d] || 0,
      status: d > now ? 'NONE' : getMood(byDate[d] || 0, allowance),
    });
    const dailyMoods = Array.from({ length: 7 }, (_, i) =>
      mood(
        dayjs
          .utc(now)
          .subtract(6 - i, 'day')
          .format('YYYY-MM-DD'),
      ),
    );
    const monday = dayjs.utc(now).subtract((dayjs.utc(now).day() + 6) % 7, 'day');
    const weekMoods = Array.from({ length: 7 }, (_, i) =>
      mood(monday.add(i, 'day').format('YYYY-MM-DD')),
    );
    const days = dailyMoods.map((d) => ({ date: d.date, spent: d.spent }));
    const current = days.reduce((n, d) => n + d.spent, 0);
    const previous = Object.entries(byDate)
      .filter(([date]) => date < days[0].date)
      .reduce((n, [, v]) => n + v, 0);
    const bills = { iOwe: 0, owedToMe: 0, items: [], active: [] };
    for (const g of groups) {
      const me = g.members.find((m) => m.userId === user.id);
      const nets = groupNets(g.members, g.bills, g.settlements);
      const net = nets[me.id];
      bills.iOwe += Math.max(0, -net);
      bills.owedToMe += Math.max(0, net);
      for (const s of simplifyDebts(nets).filter((s) => s.from === me.id || s.to === me.id)) {
        const isOwe = s.from === me.id;
        const cp = g.members.find((m) => m.id === (isOwe ? s.to : s.from));
        bills.items.push({
          groupId: g.id,
          groupName: g.name,
          title: `${isOwe ? 'Utang ke' : 'Piutang dari'} ${cp.displayName}`,
          direction: isOwe ? 'OWE' : 'OWED',
          amount: s.amount,
          counterparty: cp.displayName,
          fromMemberId: s.from,
          toMemberId: s.to,
        });
      }
      if (Object.values(nets).some((n) => n !== 0))
        bills.active.push(
          ...g.bills.map((b) => ({
            id: b.id,
            title: b.title,
            date: dateOnly(b.date),
            createdAt: b.createdAt,
            color:
              g.members.find((m) => m.id === b.paidById)?.userId === user.id
                ? '#D9EC5B'
                : '#F8CDF8',
          })),
        );
    }
    bills.active = bills.active
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      .slice(0, 12)
      .map(({ id, title, color }) => ({ id, title, color }));
    const suggestions = [];
    for (const b of bills.items.filter((b) => b.direction === 'OWE').slice(0, 1))
      suggestions.push({
        id: 'debt',
        icon: '🤝',
        title: `Lunasi utang ke ${b.counterparty}`,
        subtitle: b.groupName,
        delta: b.amount,
        direction: 'down',
        href: `/grup/${b.groupId}`,
      });
    if (survival && !survival.enough)
      suggestions.push({
        id: 'survival',
        icon: '📉',
        title: `Batasi belanja ${rupiah(survival.safeDailyLimit)}/hari`,
        subtitle: `Biar cukup sampai ${dayjs.utc(p.end).add(1, 'day').format('D MMM')}`,
        delta: Math.max(0, Math.round(survival.avgDaily - survival.safeDailyLimit)),
        direction: 'up',
        href: '/budget',
      });
    const pace = p.elapsedDays / p.periodDays;
    const over = budget.items
      .filter((c) => c.budget && c.spent / c.budget > pace + 0.15)
      .sort((a, b) => b.pct - a.pct)[0];
    if (over)
      suggestions.push({
        id: 'over',
        icon: over.icon,
        title: `Kurangi ${over.name}`,
        subtitle: `Sudah ${Math.round(over.pct)}% dari budget`,
        delta: Math.max(0, Math.floor((over.budget - over.spent) / Math.max(p.daysToPayday, 1))),
        direction: 'up',
        href: '/budget',
      });
    const saving = budget.items.find((c) => c.budget && c.spent / c.budget < pace - 0.25);
    if (saving)
      suggestions.push({
        id: 'saving',
        icon: '👏',
        title: `${saving.name} hemat!`,
        subtitle: 'Pertahankan kebiasaan baikmu',
        delta: Math.round(saving.budget * pace - saving.spent),
        direction: 'up',
        href: '/budget',
      });
    if (!suggestions.length)
      suggestions.push({
        id: 'daily',
        icon: '✨',
        title: 'Sedikit dicatat, banyak manfaat',
        subtitle: 'Catat pengeluaran tiap hari supaya estimasi lebih akurat.',
        delta: 0,
        direction: 'up',
      });
    const categories = await prisma.category.findMany({
      where: { userId: user.id, type: 'EXPENSE', archivedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
    const topCategories = [...categories]
      .sort(
        (a, b) =>
          (top.find((t) => t.categoryId === b.id)?._count.id || 0) -
          (top.find((t) => t.categoryId === a.id)?._count.id || 0),
      )
      .slice(0, 5);
    ok(res, {
      user: safeUser(user),
      period: p,
      totalBalance,
      survival,
      score: getScore(
        budget.totalSpent,
        budget.totalBudget || user.monthlyAllowance,
        p.elapsedDays,
        p.periodDays,
      ),
      budget: {
        ...budget,
        remaining: budget.totalBudget - budget.totalSpent,
        byCategory: budget.items,
      },
      dailyMoods,
      weekMoods,
      trend: {
        days,
        changePct: previous ? Math.round(((current - previous) / previous) * 100) : null,
      },
      bills,
      suggestions: suggestions.slice(0, 3),
      recent,
      recentByFilter: {
        Semua: recent.slice(0, 4),
        Pengeluaran: recentExpense,
        Pemasukan: recentIncome,
        'Split Bill': recentSplit,
      },
      topCategories,
    });
  }),
);
analyticsRoutes.get(
  '/reports/monthly',
  ah(async (req, res) => {
    const month = z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
      .parse(req.query.month || today().slice(0, 7));
    const start = dayjs.utc(`${month}-01`),
      end = start.endOf('month');
    const rows = await prisma.transaction.findMany({
      where: { userId: req.user.id, date: { gte: start.toDate(), lte: end.toDate() } },
      include: { category: true },
    });
    const income = rows.filter((t) => t.type === 'INCOME').reduce((n, t) => n + t.amount, 0);
    const expenses = rows.filter((t) => t.type === 'EXPENSE');
    const spent = expenses.reduce((n, t) => n + t.amount, 0);
    const categories = Object.values(
      expenses.reduce((a, t) => {
        a[t.categoryId] ||= { ...t.category, spent: 0 };
        a[t.categoryId].spent += t.amount;
        return a;
      }, {}),
    )
      .filter((c) => c.spent > 0)
      .sort((a, b) => b.spent - a.spent);
    const days = Object.values(
      expenses.reduce((a, t) => {
        const d = dateOnly(t.date);
        a[d] ||= { date: d, spent: 0 };
        a[d].spent += t.amount;
        return a;
      }, {}),
    ).sort((a, b) => a.date.localeCompare(b.date));
    const prev = await prisma.transaction.aggregate({
      where: {
        userId: req.user.id,
        type: 'EXPENSE',
        date: { gte: start.subtract(1, 'month').toDate(), lt: start.toDate() },
      },
      _sum: { amount: true },
    });
    const previous = prev._sum.amount || 0;
    const changePct = previous ? Math.round(((spent - previous) / previous) * 100) : null;
    const largest = [...days].sort((a, b) => b.spent - a.spent)[0];
    ok(res, {
      month,
      income,
      spent,
      difference: income - spent,
      dailyAverage: Math.round(
        spent / (month === today().slice(0, 7) ? dayjs.utc(today()).date() : start.daysInMonth()),
      ),
      categories,
      days,
      changePct,
      insights: [
        categories.length
          ? `${categories[0].name} adalah pengeluaran terbesar bulan ini.`
          : 'Belum ada pengeluaran bulan ini.',
        ...(largest
          ? [
              `Pengeluaran tertinggi pada ${dayjs.utc(largest.date).format('D MMM')}: ${rupiah(largest.spent)}.`,
            ]
          : []),
        previous
          ? changePct === 0
            ? 'Pengeluaran sama dengan bulan lalu.'
            : `Pengeluaran ${changePct > 0 ? 'naik' : 'turun'} ${Math.abs(changePct)}% dari bulan lalu.`
          : 'Belum ada data pembanding bulan lalu.',
      ],
    });
  }),
);
analyticsRoutes.get(
  '/reports/trend',
  ah(async (req, res) => {
    const count = z.coerce.number().int().min(1).max(12).default(6).parse(req.query.months);
    const currentMonth = dayjs.utc(today()).startOf('month');
    const start = currentMonth.subtract(count - 1, 'month');
    const end = currentMonth.endOf('month');
    const totals = await prisma.transaction.groupBy({
      by: ['date', 'type'],
      where: { userId: req.user.id, date: { gte: start.toDate(), lte: end.toDate() } },
      _sum: { amount: true },
    });
    ok(
      res,
      Array.from({ length: count }, (_, i) => {
        const month = start.add(i, 'month').format('YYYY-MM');
        const matching = totals.filter((t) => dateOnly(t.date).startsWith(month));
        return {
          month,
          income: matching
            .filter((t) => t.type === 'INCOME')
            .reduce((n, t) => n + (t._sum.amount || 0), 0),
          spent: matching
            .filter((t) => t.type === 'EXPENSE')
            .reduce((n, t) => n + (t._sum.amount || 0), 0),
        };
      }),
    );
  }),
);
