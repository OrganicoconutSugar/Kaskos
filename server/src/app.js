import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import { env } from './config/env.js';
import { requireAuth } from './middleware/auth.js';
import { asyncHandler } from './lib/errors.js';
import { UPLOAD_FILENAME_RE, canAccessUpload } from './lib/uploads.js';
import { authRoutes } from './modules/auth/routes.js';
import { financeRoutes } from './modules/finance/routes.js';
import { analyticsRoutes } from './modules/analytics/routes.js';
import { groupRoutes } from './modules/groups/routes.js';
import { extrasRoutes } from './modules/extras.js';

export const app = express();
app.disable('x-powered-by');
if (env.trustProxy) app.set('trust proxy', env.trustProxy);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'blob:'],
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'"],
        ...(env.cookieSecure ? {} : { 'upgrade-insecure-requests': null }),
      },
    },
  }),
);
if (!env.production) app.use(cors({ origin: env.origins, credentials: true }));
app.use(express.json({ limit: '1mb' }), cookieParser());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
app.get('/api/health', (_, res) => res.json({ data: { status: 'ok' } }));
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Terlalu banyak permintaan. Coba beberapa saat lagi.',
      },
    },
  }),
);
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.origin;
    if (origin && !env.origins.includes(origin))
      return res
        .status(403)
        .json({ error: { code: 'FORBIDDEN', message: 'Asal permintaan tidak diizinkan.' } });
    const hasBody =
      (req.headers['content-length'] && req.headers['content-length'] !== '0') ||
      Boolean(req.headers['transfer-encoding']);
    if (
      hasBody &&
      !req.is('application/json') &&
      !(req.path === '/uploads' && req.is('multipart/form-data'))
    )
      return res
        .status(415)
        .json({ error: { code: 'BAD_REQUEST', message: 'Gunakan format JSON.' } });
  }
  next();
});
app.use('/api', authRoutes);
app.use('/api', requireAuth, financeRoutes, analyticsRoutes, groupRoutes, extrasRoutes);
app.use('/api', (_, res) =>
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.' } }),
);
app.get(
  '/uploads/:file',
  requireAuth,
  asyncHandler(async (req, res) => {
    const file = req.params.file;
    if (!UPLOAD_FILENAME_RE.test(file))
      return res
        .status(404)
        .json({ error: { code: 'NOT_FOUND', message: 'File tidak ditemukan.' } });
    if (!(await canAccessUpload(file, req.user.id)))
      return res
        .status(403)
        .json({ error: { code: 'FORBIDDEN', message: 'Tidak memiliki akses ke file ini.' } });
    const filePath = path.join(env.uploadDir, file);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.sendFile(filePath, (err) => {
      if (err && !res.headersSent)
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File tidak ditemukan.' } });
    });
  }),
);
if (env.production) {
  const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
  app.use(express.static(dist));
  app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError)
    return res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Periksa kembali data yang diisi.',
        details: error.issues.map((i) => ({ path: i.path, message: i.message })),
      },
    });
  if (error.code === 'P2002')
    return res.status(409).json({
      error: { code: 'CONFLICT', message: 'Data dengan nama atau email tersebut sudah ada.' },
    });
  if (error.code === 'P2003')
    return res.status(409).json({
      error: { code: 'CONFLICT', message: 'Data masih terkait dengan data lain.' },
    });
  if (error.code === 'P2025')
    return res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' },
    });
  if (error.code === 'LIMIT_FILE_SIZE')
    return res
      .status(422)
      .json({ error: { code: 'VALIDATION_ERROR', message: 'Ukuran foto maksimal 2 MB.' } });
  if (error.type === 'entity.parse.failed')
    return res
      .status(400)
      .json({ error: { code: 'BAD_REQUEST', message: 'Format JSON tidak valid.' } });
  if (error.status)
    return res.status(error.status).json({
      error: {
        code: error.code || 'VALIDATION_ERROR',
        message:
          {
            PERCENT_MISMATCH: 'Total persentase harus 100%.',
            SHARES_MISMATCH: 'Jumlah porsi harus sama dengan total.',
            INVALID_ITEM: 'Setiap item harus memiliki peserta dan nominal valid.',
            INVALID_TOTAL: 'Total tagihan tidak valid.',
          }[error.code] || error.message,
      },
    });
  console.error('API error:', {
    method: req.method,
    path: req.originalUrl,
    code: error.code,
    name: error.name,
    message: error.message,
    stack: error.stack,
  });
  res
    .status(500)
    .json({ error: { code: 'INTERNAL', message: 'Ada kendala di server. Coba lagi sebentar.' } });
});
