import pg from 'pg';

import type { DatabaseConfig } from './config.js';

export function createDatabasePool(config: DatabaseConfig): pg.Pool {
  return new pg.Pool({
    connectionString: config.connectionString,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    max: config.maxConnections,
  });
}
