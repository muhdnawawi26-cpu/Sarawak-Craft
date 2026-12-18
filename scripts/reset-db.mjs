// Rebuilds the LOCAL development database from the migrations (schema + seed data).
//   npm run db:reset      (stop `npm run api` first)
// It only touches .wrangler/state, the local copy. The live database is never changed by this script.
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

rmSync(new URL('../.wrangler/state', import.meta.url), { recursive: true, force: true });
execSync('npx wrangler d1 migrations apply sarawakcraft-db --local', { stdio: 'inherit' });
