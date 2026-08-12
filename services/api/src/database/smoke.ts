import 'dotenv/config';

import { loadDatabaseConfig } from './config.js';
import { createDatabasePool } from './pool.js';
import { readPostgisVersion } from './postgis.js';

async function main(): Promise<void> {
  let pool: ReturnType<typeof createDatabasePool> | undefined;

  try {
    const config = loadDatabaseConfig();
    pool = createDatabasePool(config);
    const version = await readPostgisVersion(pool);
    console.log(`PostgreSQL/PostGIS connection ready (${version}).`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'PostGIS smoke check failed');
    process.exitCode = 1;
  } finally {
    await pool?.end();
  }
}

await main();
