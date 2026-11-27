import { env } from './config/env.js';
import { app } from './app.js';
import { prisma } from './db/prisma.js';
await prisma.$connect();
const server = app.listen(
  env.port,
  process.env.HOST || (env.production ? '0.0.0.0' : '127.0.0.1'),
  () => console.log(`KasKos API http://localhost:${env.port}`),
);
for (const signal of ['SIGTERM', 'SIGINT'])
  process.on(signal, () =>
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    }),
  );
