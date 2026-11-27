import { copyFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
if (!existsSync('server/.env')) copyFileSync('server/.env.example', 'server/.env');
const result = spawnSync('npm', ['run', 'prisma:generate', '-w', 'server'], { stdio: 'inherit' });
process.exit(result.status || 0);
