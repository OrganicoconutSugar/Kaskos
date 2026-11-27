import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../db/prisma.js';
import { AppError, asyncHandler } from '../lib/errors.js';

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.cookieSecure,
  path: '/',
};

export const setSession = (res, id) =>
  res.cookie('kaskos_token', jwt.sign({}, env.secret, { subject: id, expiresIn: '7d' }), {
    ...cookieOptions,
    maxAge: 7 * 86400000,
  });

export const requireAuth = asyncHandler(async (req, res, next) => {
  let payload;
  try {
    payload = jwt.verify(req.cookies.kaskos_token, env.secret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'UNAUTHENTICATED', 'Silakan masuk untuk melanjutkan.');
  }
  req.user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!req.user) throw new AppError(401, 'UNAUTHENTICATED', 'Sesi berakhir. Silakan masuk lagi.');
  next();
});
