import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db/prisma.js';
import { defaultCategories } from '../src/lib/defaults.js';
import { today, dayjs, dbDate, getPeriod } from '../src/lib/period.js';
import { saveBill } from '../src/modules/groups/service.js';
const emails = ['demo@kaskos.app', 'dimas@kaskos.app', 'sari@kaskos.app'];
const now = today();
const hash = await bcrypt.hash('Demo1234!', 12);
try {
  await prisma.$transaction(
    async (tx) => {
      // Only reset the well-known seeded group. Refuse to delete demo users that joined other groups.
      const old = await tx.group.findUnique({ where: { inviteCode: 'GENGKS' } });
      if (old) {
        await tx.bill.deleteMany({ where: { groupId: old.id } });
        await tx.settlement.deleteMany({ where: { groupId: old.id } });
        await tx.group.delete({ where: { id: old.id } });
      }
      const used = await tx.groupMember.count({ where: { user: { email: { in: emails } } } });
      if (used)
        throw new Error(
          'Akun demo sudah bergabung ke grup lain. Seed dibatalkan agar data grup tidak hilang.',
        );
      await tx.user.deleteMany({ where: { email: { in: emails } } });
      const users = [];
      for (let i = 0; i < 3; i++)
        users.push(
          await tx.user.create({
            data: {
              email: emails[i],
              name: ['Rina', 'Dimas', 'Sari'][i],
              passwordHash: hash,
              payday: 5,
              monthlyAllowance: 1500000,
              avatarColor: ['#D9EC5B', '#6DB6D3', '#F8CDF8'][i],
              wallets: {
                create:
                  i === 0
                    ? [
                        { name: 'Tunai', isDefault: true, initialBalance: 300000 },
                        { name: 'BCA', type: 'BANK', initialBalance: 1200000 },
                        { name: 'GoPay', type: 'EWALLET', initialBalance: 150000 },
                      ]
                    : [{ name: 'Tunai', isDefault: true, initialBalance: 500000 }],
              },
              categories: { create: defaultCategories },
            },
            include: { wallets: true, categories: true },
          }),
        );
      const rina = users[0],
        wallet = rina.wallets.find((w) => w.isDefault);
      const budgets = [600000, 200000, 80000, 150000, 150000, 100000, 150000, 70000];
      for (const [i, c] of rina.categories.filter((c) => c.type === 'EXPENSE').entries())
        await tx.category.update({ where: { id: c.id }, data: { budgetAmount: budgets[i] } });
      let seed = 42;
      const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
      const expense = rina.categories.filter((c) => c.type === 'EXPENSE');
      for (let i = 0; i < 34; i++) {
        const ago = 7 + Math.floor(random() * 23);
        const c = expense[random() < 0.6 ? 0 : Math.floor(random() * 8)];
        await tx.transaction.create({
          data: {
            userId: rina.id,
            walletId: rina.wallets.find((w) => w.name === 'BCA').id,
            categoryId: c.id,
            type: 'EXPENSE',
            amount: (8 + Math.floor(random() * 68)) * 1000,
            note: ['Makan siang di kantin', 'Bekal minggu ini', 'Jajan sore', 'Kebutuhan kuliah'][
              i % 4
            ],
            date: dbDate(dayjs.utc(now).subtract(ago, 'day').format('YYYY-MM-DD')),
          },
        });
      }
      // Recent days cover all five mood bands; two daily records can exceed Rp75.000 together.
      for (const [i, amount] of [20000, 40000, 60000, 80000, 110000, 35000].entries()) {
        const date = dbDate(
          dayjs
            .utc(now)
            .subtract(5 - i, 'day')
            .format('YYYY-MM-DD'),
        );
        for (const [part, value] of (amount === 110000
          ? [55000, 35000, 20000]
          : amount > 75000
            ? [55000, amount - 55000]
            : [amount]
        ).entries())
          await tx.transaction.create({
            data: {
              userId: rina.id,
              walletId: rina.wallets.find((w) => w.name === 'BCA').id,
              categoryId: expense[part === 1 ? 3 : part === 2 ? 6 : 0].id,
              type: 'EXPENSE',
              amount: value,
              note: [
                'Sarapan bubur ayam',
                'Makan siang di kantin',
                'Belanja mingguan',
                'Makan dan camilan',
                'Makan bareng teman',
                'Nasi ayam + es teh',
              ][i],
              date,
            },
          });
      }
      await tx.transaction.create({
        data: {
          userId: rina.id,
          walletId: rina.wallets.find((w) => w.name === 'BCA').id,
          categoryId: rina.categories.find((c) => c.name === 'Kiriman Ortu').id,
          type: 'INCOME',
          amount: 1500000,
          note: 'Kiriman bulanan dari rumah 💌',
          date: dbDate(getPeriod(5, now).start),
        },
      });
      const g = await tx.group.create({
        data: {
          name: 'Geng Kos',
          emoji: '🏠',
          inviteCode: 'GENGKS',
          members: {
            create: [
              ...users.map((u, i) => ({
                userId: u.id,
                displayName: u.name,
                role: i === 0 ? 'OWNER' : 'MEMBER',
              })),
              { displayName: 'Bayu' },
            ],
          },
        },
        include: { members: true },
      });
      const ids = g.members.map((m) => m.id),
        r = g.members.find((m) => m.userId === rina.id),
        d = g.members.find((m) => m.userId === users[1].id);
      const date = dayjs.utc(now).subtract(7, 'day').format('YYYY-MM-DD');
      const common = {
        date,
        paidByMemberId: r.id,
        participantIds: ids,
        categoryName: 'Makan',
        note: '',
      };
      await saveBill(tx, g.id, rina.id, {
        ...common,
        title: 'Makan bakso bareng',
        splitMode: 'ITEMIZED',
        items: [
          { name: 'Bakso urat', price: 20000, qty: 4, assigneeIds: ids },
          { name: 'Es teh', price: 5000, qty: 2, assigneeIds: ids.slice(0, 2) },
        ],
        extraAmount: 5000,
      });
      await saveBill(tx, g.id, rina.id, {
        ...common,
        title: 'Galon mingguan',
        splitMode: 'EQUAL',
        paidByMemberId: d.id,
        total: 22000,
        categoryName: 'Kos & Listrik',
      });
      await saveBill(tx, g.id, rina.id, {
        ...common,
        title: 'Listrik kos November',
        splitMode: 'PERCENT',
        total: 160000,
        percents: Object.fromEntries(ids.map((id, i) => [id, [4000, 2000, 2000, 2000][i]])),
        categoryName: 'Kos & Listrik',
      });
      await saveBill(tx, g.id, rina.id, {
        ...common,
        title: 'Nonton bioskop',
        splitMode: 'EXACT',
        paidByMemberId: d.id,
        total: 180000,
        amounts: Object.fromEntries(ids.map((id) => [id, 45000])),
        categoryName: 'Nongkrong',
      });
      await tx.settlement.create({
        data: {
          groupId: g.id,
          fromMemberId: d.id,
          toMemberId: r.id,
          createdById: r.id,
          amount: 15000,
          date: dbDate(date),
          note: 'Bayar sebagian dulu',
        },
      });
    },
    { timeout: 30000 },
  );
  console.log('Seed selesai. Masuk: demo@kaskos.app / Demo1234!');
} finally {
  await prisma.$disconnect();
}
