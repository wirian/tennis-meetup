import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const MIGRATION_FILE_PATTERN = /^(\d{4})_([a-z0-9]+(?:_[a-z0-9]+)*)\.sql$/;

export interface MigrationSource {
  filename: string;
  sql: string;
}

export interface MigrationDefinition extends MigrationSource {
  checksum: string;
  name: string;
  version: number;
}

export async function loadMigrations(directory: string): Promise<MigrationDefinition[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const sqlFilenames = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.sql'))
    .map((entry) => entry.name);

  const sources = await Promise.all(
    sqlFilenames.map(async (filename) => ({
      filename,
      sql: await readFile(join(directory, filename), 'utf8'),
    })),
  );

  return defineMigrations(sources);
}

export function defineMigrations(sources: readonly MigrationSource[]): MigrationDefinition[] {
  if (sources.length === 0) {
    throw new Error('No SQL migration files were found');
  }

  const migrations = sources.map((source) => defineMigration(source));
  migrations.sort((left, right) => left.version - right.version);

  let expectedVersion = 1;

  for (const migration of migrations) {
    if (migration.version !== expectedVersion) {
      throw new Error(
        `Migration sequence is not contiguous: expected ${formatVersion(expectedVersion)} but found ${formatVersion(migration.version)}`,
      );
    }

    expectedVersion += 1;
  }

  return migrations;
}

export function formatVersion(version: number): string {
  return version.toString().padStart(4, '0');
}

function defineMigration(source: MigrationSource): MigrationDefinition {
  const match = MIGRATION_FILE_PATTERN.exec(source.filename);

  if (!match) {
    throw new Error(
      `Invalid migration filename "${source.filename}"; expected NNNN_lowercase_name.sql`,
    );
  }

  const normalizedSql = source.sql.replaceAll('\r\n', '\n');

  if (!normalizedSql.trim()) {
    throw new Error(`Migration ${source.filename} must not be empty`);
  }

  const version = Number(match[1]);

  if (!Number.isSafeInteger(version) || version < 1) {
    throw new Error(`Migration ${source.filename} has an invalid version`);
  }

  return {
    ...source,
    checksum: createHash('sha256').update(normalizedSql).digest('hex'),
    name: match[2] ?? '',
    sql: normalizedSql,
    version,
  };
}
