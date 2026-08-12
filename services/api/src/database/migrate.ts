import 'dotenv/config';

import { resolve } from 'node:path';

import { loadDatabaseConfig } from './config.js';
import { runMigrations } from './migration-runner.js';
import { createDatabasePool } from './pool.js';

async function main(): Promise<void> {
  let pool: ReturnType<typeof createDatabasePool> | undefined;

  try {
    const config = loadDatabaseConfig();
    pool = createDatabasePool(config);
    const migrationDirectory = resolve(process.cwd(), 'migrations');
    const result = await runMigrations(pool, migrationDirectory);

    if (result.applied.length === 0) {
      console.log(`Database is current; ${result.alreadyApplied} migration(s) already applied.`);
    } else {
      console.log(`Applied ${result.applied.length} migration(s): ${result.applied.join(', ')}`);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Database migration failed');
    process.exitCode = 1;
  } finally {
    await pool?.end();
  }
}

await main();
