import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { prisma } from '../../db/prisma.js';
import { asyncHandler, ok, fail } from '../../lib/errors.js';
import { safeUser, defaultCategories } from '../../lib/defaults.js';
import { requireAuth, setSession, cookieOptions } from '../../middleware/auth.js';
import { validate, z, name, nonnegative, password } from '../../middleware/validate.js';
export const authRoutes = Router();
const limit = rateLimit({
  windowMs: 15 * 60000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: { code: 'RATE_LIMITED', message: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' },
  },
});
const email = z.string().trim().email('Email tidak valid.').toLowerCase();
authRoutes.post(
  '/auth/register',
  limit,
  validate(
    z.object({
      name,
      email,
      password,
      monthlyAllowance: nonnegative.default(0),
      payday: z.number().int().min(1).max(28).default(1),
    }),
  ),
  asyncHandler(async (req, res) => {
    const { password: pass, ...data } = req.body;
    const hash = await bcrypt.hash(pass, 12);
    const user = await prisma.$transaction((tx) =>
      tx.user.create({
        data: {
          ...data,
          passwordHash: hash,
          wallets: { create: { name: 'Tunai', isDefault: true } },
          categories: { create: defaultCategories },
        },
      }),
    );
    setSession(res, user.id);
    ok(res, safeUser(user), 201);
  }),
);
authRoutes.post(
  '/auth/login',
  limit,
  validate(z.object({ email, password: z.string().max(72) })),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { email: req.body.email } });
    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash)))
      fail('Email atau password salah.', 'INVALID_CREDENTIALS', 401);
    setSession(res, user.id);
    ok(res, safeUser(user));
  }),
);
authRoutes.post('/auth/logout', (req, res) => {
  res.clearCookie('kaskos_token', cookieOptions);
  ok(res, { success: true });
});
authRoutes.get('/auth/me', requireAuth, (req, res) => ok(res, safeUser(req.user)));
authRoutes.patch(
  '/me',
  requireAuth,
  validate(
    z.object({
      name: name.optional(),
      monthlyAllowance: nonnegative.optional(),
      payday: z.number().int().min(1).max(28).optional(),
      avatarColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .optional(),
    }),
  ),
  asyncHandler(async (req, res) =>
    ok(res, safeUser(await prisma.user.update({ where: { id: req.user.id }, data: req.body }))),
  ),
);
authRoutes.patch(
  '/me/password',
  requireAuth,
  limit,
  validate(z.object({ currentPassword: z.string().max(72), newPassword: password })),
  asyncHandler(async (req, res) => {
    if (!(await bcrypt.compare(req.body.currentPassword, req.user.passwordHash)))
      fail('Password lama tidak cocok.');
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash: await bcrypt.hash(req.body.newPassword, 12) },
    });
    res.clearCookie('kaskos_token', cookieOptions);
    ok(res, { success: true });
  }),
);
