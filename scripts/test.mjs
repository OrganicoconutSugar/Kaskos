import { config } from 'dotenv';
import pg from 'pg';
import { spawnSync } from 'node:child_process';
config({ path: 'server/.env' });
const url = new URL(process.env.TEST_DATABASE_URL || process.env.DATABASE_URL);
if (!process.env.TEST_DATABASE_URL) url.pathname = '/kaskos_test';
if (!/^\/[a-zA-Z0-9_]+_test$/.test(url.pathname))
  throw new Error('Tes hanya boleh memakai nama database berakhiran _test.');
const dbName = url.pathname.slice(1),
  admin = new URL(url);
admin.pathname = '/postgres';
admin.search = '';
const client = new pg.Client({ connectionString: admin.toString() });
await client.connect();
if (!(await client.query('SELECT 1 FROM pg_database WHERE datname=$1', [dbName])).rowCount)
  await client.query(`CREATE DATABASE "${dbName}"`);
await client.end();
const env = {
  ...process.env,
  DATABASE_URL: url.toString(),
  TEST_DATABASE_URL: url.toString(),
  NODE_ENV: 'test',
};
for (const args of [
  ['run', 'db:migrate', '-w', 'server'],
  ['run', 'test', '-w', 'server'],
]) {
  const result = spawnSync('npm', args, { stdio: 'inherit', env });
  if (result.status) process.exit(result.status);
}
