import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = fileURLToPath(new URL('../../', import.meta.url));
const production = process.env.NODE_ENV === 'production';
const rawOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// In development, Vite binds to 127.0.0.1:5173 while docs/env use localhost:5173; allow both.
const origins = new Set(rawOrigins);
if (!production) {
  for (const o of [...origins]) {
    if (o.includes('://localhost:')) origins.add(o.replace('://localhost:', '://127.0.0.1:'));
    if (o.includes('://127.0.0.1:')) origins.add(o.replace('://127.0.0.1:', '://localhost:'));
  }
}

const rawUploadDir = process.env.UPLOAD_DIR || './uploads';
const uploadDir = path.isAbsolute(rawUploadDir)
  ? rawUploadDir
  : path.resolve(serverRoot, rawUploadDir);

const cookieSecure =
  process.env.COOKIE_SECURE !== undefined ? process.env.COOKIE_SECURE === 'true' : production;

const rawTrustProxy = process.env.TRUST_PROXY;
const trustProxy =
  rawTrustProxy === undefined || rawTrustProxy === '' || rawTrustProxy === 'false'
    ? false
    : rawTrustProxy === 'true'
      ? 1
      : /^\d+$/.test(rawTrustProxy)
        ? Number(rawTrustProxy)
        : rawTrustProxy;

export const env = {
  port: Number(process.env.PORT || 4000),
  production,
  secret: process.env.JWT_SECRET,
  origin: rawOrigins[0],
  origins: [...origins],
  uploadDir,
  cookieSecure,
  trustProxy,
};

if (!env.secret || env.secret.length < 32)
  throw new Error('JWT_SECRET harus minimal 32 karakter. Salin .env.example ke .env.');
