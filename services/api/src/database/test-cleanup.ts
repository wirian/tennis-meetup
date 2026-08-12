import type { Pool } from 'pg';

import type { DatabaseConfig } from './config.js';

interface ApplicationTableRow {
  table_name: string;
}

const PRESERVED_TABLES = ['schema_migrations', 'spatial_ref_sys'];

export async function cleanupTestDatabase(
  pool: Pool,
  config: Pick<DatabaseConfig, 'environment'>,
): Promise<string[]> {
  if (config.environment !== 'test') {
    throw new Error('Database fixture cleanup is restricted to the test environment');
  }

  const result = await pool.query<ApplicationTableRow>(
    `
      SELECT tablename AS table_name
      FROM pg_catalog.pg_tables
      WHERE schemaname = current_schema()
        AND tablename <> ALL($1::text[])
      ORDER BY tablename
    `,
    [PRESERVED_TABLES],
  );

  const tableNames = result.rows.map((row) => row.table_name);

  if (tableNames.length === 0) {
    return [];
  }

  const identifiers = tableNames.map(quoteIdentifier).join(', ');
  await pool.query(`TRUNCATE TABLE ${identifiers} RESTART IDENTITY CASCADE`);

  return tableNames;
}

function quoteIdentifier(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}
