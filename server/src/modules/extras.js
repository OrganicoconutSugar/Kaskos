import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../db/prisma.js';
import { env } from '../config/env.js';
import { asyncHandler as ah, ok, fail } from '../lib/errors.js';
import { registerPendingUpload } from '../lib/uploads.js';

export const extrasRoutes = Router();

const uploadLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: { code: 'RATE_LIMITED', message: 'Terlalu banyak unggahan foto. Coba lagi sebentar.' },
  },
});

extrasRoutes.get(
  '/notifications',
  ah(async (req, res) => {
    const where = { userId: req.user.id };
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { ...where, ...(req.query.unread === '1' ? { readAt: null } : {}) },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.notification.count({ where: { ...where, readAt: null } }),
    ]);
    ok(res, { items, unreadCount });
  }),
);

extrasRoutes.patch(
  '/notifications/:id/read',
  ah(async (req, res) => {
    const r = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: { readAt: new Date() },
    });
    if (!r.count) fail('Notifikasi tidak ditemukan.', 'NOT_FOUND', 404);
    ok(res, { success: true });
  }),
);

extrasRoutes.post(
  '/notifications/read-all',
  ah(async (req, res) => {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    ok(res, { success: true });
  }),
);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_, file, cb) =>
    cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

extrasRoutes.post(
  '/uploads',
  uploadLimit,
  upload.single('file'),
  ah(async (req, res) => {
    const f = req.file;
    if (!f) fail('Pilih foto JPEG, PNG, atau WebP maksimal 2 MB.');
    const b = f.buffer;
    let ext;
    if (b[0] === 255 && b[1] === 216 && b[2] === 255) ext = 'jpg';
    else if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ext = 'png';
    else if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP')
      ext = 'webp';
    if (!ext || { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext] !== f.mimetype)
      fail('Isi file tidak cocok dengan format gambar.');
    const filename = `${randomUUID()}.${ext}`;
    await mkdir(env.uploadDir, { recursive: true });
    await writeFile(path.join(env.uploadDir, filename), b, { flag: 'wx' });
    registerPendingUpload(filename, req.user.id);
    ok(res, { url: `/uploads/${filename}` }, 201);
  }),
);
