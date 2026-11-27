import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';

export const UPLOAD_FILENAME_RE = /^[a-f0-9-]+\.(jpg|png|webp)$/;
export const UPLOAD_URL_RE = /^\/uploads\/([a-f0-9-]+\.(jpg|png|webp))$/;

const PENDING_TTL_MS = 2 * 60 * 60 * 1000;
const pendingUploads = new Map();

function prunePending(now = Date.now()) {
  for (const [key, value] of pendingUploads.entries()) {
    if (value.expiresAt <= now) pendingUploads.delete(key);
  }
}

export function registerPendingUpload(filename, userId) {
  prunePending();
  pendingUploads.set(filename, { userId, expiresAt: Date.now() + PENDING_TTL_MS });
}

export function extractUploadFilename(url) {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(UPLOAD_URL_RE);
  return match ? match[1] : null;
}

export async function canAccessUpload(filename, userId, db = prisma) {
  if (!UPLOAD_FILENAME_RE.test(filename)) return false;
  prunePending();
  const pending = pendingUploads.get(filename);
  if (pending && pending.userId === userId) return true;
  const url = `/uploads/${filename}`;
  const [bill, settlement] = await Promise.all([
    db.bill.findFirst({
      where: {
        receiptUrl: url,
        deletedAt: null,
        group: { members: { some: { userId, removedAt: null } } },
      },
      select: { id: true },
    }),
    db.settlement.findFirst({
      where: {
        proofUrl: url,
        group: { members: { some: { userId, removedAt: null } } },
      },
      select: { id: true },
    }),
  ]);
  return Boolean(bill || settlement);
}

export async function cleanupUnusedUploads(urls) {
  const uniqueUrls = [...new Set((urls || []).filter((u) => extractUploadFilename(u)))];
  for (const url of uniqueUrls) {
    const filename = extractUploadFilename(url);
    const [bills, settlements] = await Promise.all([
      prisma.bill.count({ where: { receiptUrl: url, deletedAt: null } }),
      prisma.settlement.count({ where: { proofUrl: url } }),
    ]);
    if (bills === 0 && settlements === 0) {
      pendingUploads.delete(filename);
      await unlink(path.join(env.uploadDir, filename)).catch(() => {});
    }
  }
}
