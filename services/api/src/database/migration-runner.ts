import type { Pool, PoolClient } from 'pg';

import { formatVersion, loadMigrations, type MigrationDefinition } from './migration-files.js';

const MIGRATION_LOCK_KEY = 847_002_001;

interface AppliedMigrationRow {
  checksum: string;
  name: string;
  version: number;
}

export interface MigrationRunResult {
  alreadyApplied: number;
  applied: string[];
}

export async function runMigrations(
  pool: Pool,
  migrationDirectory: string,
): Promise<MigrationRunResult> {
  const migrations = await loadMigrations(migrationDirectory);
  let client: PoolClient;

  try {
    client = await pool.connect();
  } catch (cause) {
    throw new Error('Could not connect to PostgreSQL to run migrations', { cause });
  }

  let lockAcquired = false;

  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_KEY]);
    lockAcquired = true;
    await ensureMigrationTable(client);

    const appliedRows = await readAppliedMigrations(client);
    validateAppliedMigrations(migrations, appliedRows);

    const appliedVersions = new Set(appliedRows.map((row) => row.version));
    const pendingMigrations = migrations.filter(
      (migration) => !appliedVersions.has(migration.version),
    );
    const applied: string[] = [];

    for (const migration of pendingMigrations) {
      await applyMigration(client, migration);
      applied.push(migration.filename);
    }

    return {
      alreadyApplied: appliedRows.length,
      applied,
    };
  } finally {
    if (lockAcquired) {
      await client
        .query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_KEY])
        .catch(() => undefined);
    }

    client.release();
  }
}

async function ensureMigrationTable(client: PoolClient): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version integer PRIMARY KEY,
      name text NOT NULL,
      checksum text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

async function readAppliedMigrations(client: PoolClient): Promise<AppliedMigrationRow[]> {
  const result = await client.query<AppliedMigrationRow>(`
    SELECT version, name, checksum
    FROM schema_migrations
    ORDER BY version ASC
  `);

  return result.rows;
}

function validateAppliedMigrations(
  migrations: readonly MigrationDefinition[],
  appliedRows: readonly AppliedMigrationRow[],
): void {
  const migrationsByVersion = new Map(
    migrations.map((migration) => [migration.version, migration] as const),
  );

  let expectedAppliedVersion = 1;

  for (const applied of appliedRows) {
    if (applied.version !== expectedAppliedVersion) {
      throw new Error(
        `Applied migration history is not contiguous: expected ${formatVersion(expectedAppliedVersion)} but found ${formatVersion(applied.version)}`,
      );
    }

    const source = migrationsByVersion.get(applied.version);

    if (!source) {
      throw new Error(
        `Applied migration ${formatVersion(applied.version)} has no matching SQL file`,
      );
    }

    if (source.name !== applied.name || source.checksum !== applied.checksum) {
      throw new Error(`Applied migration ${source.filename} does not match its recorded checksum`);
    }

    expectedAppliedVersion += 1;
  }
}

async function applyMigration(client: PoolClient, migration: MigrationDefinition): Promise<void> {
  await client.query('BEGIN');

  try {
    await client.query(migration.sql);
    await client.query(
      `
        INSERT INTO schema_migrations (version, name, checksum)
        VALUES ($1, $2, $3)
      `,
      [migration.version, migration.name, migration.checksum],
    );
    await client.query('COMMIT');
  } catch (cause) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw new Error(`Migration ${migration.filename} failed and was rolled back`, { cause });
  }
}
