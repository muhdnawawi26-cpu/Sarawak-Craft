// Writes docs/database-export.sql: the whole schema and the starting data in one file.
//   npm run export-db
// (The migrations are the single source of truth, so the export is just them joined together.)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const folder = new URL('../migrations/', import.meta.url);
const parts = readdirSync(folder)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => `-- ===== ${name} =====\n${readFileSync(new URL(name, folder), 'utf8')}`);

writeFileSync(new URL('../docs/database-export.sql', import.meta.url), parts.join('\n'));
console.log(`Wrote docs/database-export.sql from ${parts.length} migration files.`);
