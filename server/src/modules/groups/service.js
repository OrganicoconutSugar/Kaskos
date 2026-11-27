import { prisma } from '../../db/prisma.js';
import { fail } from '../../lib/errors.js';
import { calculateShares } from '../../lib/split.js';
import { groupNets, simplifyDebts } from '../../lib/debts.js';
import { dbDate } from '../../lib/period.js';
import { canAccessUpload, extractUploadFilename } from '../../lib/uploads.js';
import { lockUser, budgetAlerts } from '../finance/service.js';

export async function membership(groupId, userId, db = prisma) {
  const m = await db.groupMember.findFirst({ where: { groupId, userId, removedAt: null } });
  if (!m) fail('Kamu bukan anggota grup ini.', 'FORBIDDEN', 403);
  return m;
}

export const lockGroup = (tx, id) =>
  tx.$queryRaw`SELECT id FROM "Group" WHERE id = ${id} FOR UPDATE`;

export async function groupState(id, db = prisma) {
  const group = await db.group.findUnique({
    where: { id },
    include: {
      members: true,
      bills: { where: { deletedAt: null }, include: { shares: true, paidBy: true } },
      settlements: { include: { from: true, to: true }, orderBy: { createdAt: 'desc' } },
    },
  });
  if (!group) fail('Grup tidak ditemukan.', 'NOT_FOUND', 404);
  const nets = groupNets(group.members, group.bills, group.settlements);
  return {
    group: { id: group.id, name: group.name, emoji: group.emoji, inviteCode: group.inviteCode },
    members: group.members,
    nets,
    suggestions: simplifyDebts(nets),
    bills: group.bills,
    settlements: group.settlements,
  };
}

export async function saveBill(tx, groupId, userId, input, billId, cleanupUrls = []) {
  await lockGroup(tx, groupId);
  const creator = await membership(groupId, userId, tx);
  const members = await tx.groupMember.findMany({ where: { groupId, removedAt: null } });
  if (
    !members.some((m) => m.id === input.paidByMemberId) ||
    input.participantIds.some((id) => !members.some((m) => m.id === id))
  )
    fail('Peserta dan penalang harus anggota aktif grup.');

  const nextReceiptUrl = input.receiptUrl || null;
  if (nextReceiptUrl) {
    const filename = extractUploadFilename(nextReceiptUrl);
    if (!filename || !(await canAccessUpload(filename, userId, tx)))
      fail('Foto struk tidak dapat digunakan.', 'FORBIDDEN', 403);
  }

  if (billId) {
    const old = await tx.bill.findFirst({ where: { id: billId, groupId, deletedAt: null } });
    if (!old || old.createdById !== creator.id)
      fail('Hanya pembuat yang bisa mengubah tagihan.', 'FORBIDDEN', 403);
    if (old.receiptUrl && old.receiptUrl !== nextReceiptUrl) cleanupUrls.push(old.receiptUrl);
    await tx.transaction.deleteMany({ where: { billShare: { billId } } });
    await tx.billShare.deleteMany({ where: { billId } });
    await tx.billItem.deleteMany({ where: { billId } });
  }

  const { total, shares } = calculateShares(input);
  const data = {
    groupId,
    title: input.title,
    date: dbDate(input.date),
    total,
    extraAmount: input.splitMode === 'ITEMIZED' ? input.extraAmount || 0 : 0,
    splitMode: input.splitMode,
    paidById: input.paidByMemberId,
    createdById: creator.id,
    categoryName: input.categoryName,
    note: input.note,
    receiptUrl: nextReceiptUrl,
    shares: { create: shares },
    items:
      input.splitMode === 'ITEMIZED'
        ? {
            create: input.items.map((i) => ({
              name: i.name,
              price: i.price,
              qty: i.qty,
              assignees: { create: i.assigneeIds.map((memberId) => ({ memberId })) },
            })),
          }
        : undefined,
  };
  const bill = billId
    ? await tx.bill.update({ where: { id: billId }, data, include: { shares: true } })
    : await tx.bill.create({ data, include: { shares: true } });

  const participantUsers = members
    .filter((m) => m.userId && shares.some((s) => s.memberId === m.id))
    .sort((a, b) => a.userId.localeCompare(b.userId));

  for (const member of participantUsers) {
    await lockUser(tx, member.userId);
    const share = bill.shares.find((s) => s.memberId === member.id);
    if (share.amount > 0) {
      const wallet =
        (await tx.wallet.findFirst({
          where: { userId: member.userId, isDefault: true, archivedAt: null },
        })) ||
        (await tx.wallet.findFirst({
          where: { userId: member.userId, archivedAt: null },
        }));
      if (wallet) {
        let category = await tx.category.findFirst({
          where: {
            userId: member.userId,
            type: 'EXPENSE',
            name: input.categoryName,
            archivedAt: null,
          },
        });
        if (!category)
          category = await tx.category.upsert({
            where: {
              userId_type_name: { userId: member.userId, type: 'EXPENSE', name: 'Lainnya' },
            },
            create: {
              userId: member.userId,
              type: 'EXPENSE',
              name: 'Lainnya',
              icon: '🎲',
              color: '#8A8A8A',
            },
            update: { archivedAt: null },
          });
        await tx.transaction.create({
          data: {
            userId: member.userId,
            walletId: wallet.id,
            categoryId: category.id,
            type: 'EXPENSE',
            amount: share.amount,
            note: input.title,
            date: dbDate(input.date),
            billShareId: share.id,
          },
        });
        const user = await tx.user.findUnique({ where: { id: member.userId } });
        await budgetAlerts(tx, user, category.id);
      }
    }
    if (member.userId !== userId && !billId)
      await tx.notification.create({
        data: {
          userId: member.userId,
          type: 'BILL_ADDED',
          title: `Tagihan baru: ${input.title}`,
          body: `Porsimu Rp${share.amount.toLocaleString('id-ID')}`,
          data: { billId: bill.id, groupId },
        },
      });
  }

  // Notify payer if someone else recorded a bill paid by them and they are not a participant.
  if (!billId) {
    const payer = members.find((m) => m.id === input.paidByMemberId);
    if (
      payer?.userId &&
      payer.userId !== userId &&
      !participantUsers.some((m) => m.id === payer.id)
    )
      await tx.notification.create({
        data: {
          userId: payer.userId,
          type: 'BILL_ADDED',
          title: `Tagihan baru: ${input.title}`,
          body: `Kamu dicatat menalangi Rp${total.toLocaleString('id-ID')}`,
          data: { billId: bill.id, groupId },
        },
      });
  }

  return bill;
}
