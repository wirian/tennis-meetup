import { resolve } from 'node:path';

import { loadMigrations } from './migration-files.js';

async function main(): Promise<void> {
  try {
    const migrationDirectory = resolve(process.cwd(), 'migrations');
    const migrations = await loadMigrations(migrationDirectory);
    console.log(`Validated ${migrations.length} migration file(s).`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Migration validation failed');
    process.exitCode = 1;
  }
}

await main();
