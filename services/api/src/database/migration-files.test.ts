import { describe, expect, it } from 'vitest';

import { defineMigrations } from './migration-files.js';

describe('migration file validation', () => {
  it('orders a contiguous migration sequence', () => {
    const migrations = defineMigrations([
      { filename: '0002_create_example.sql', sql: 'SELECT 2;' },
      { filename: '0001_enable_postgis.sql', sql: 'SELECT 1;' },
    ]);

    expect(migrations.map((migration) => migration.filename)).toEqual([
      '0001_enable_postgis.sql',
      '0002_create_example.sql',
    ]);
  });

  it('rejects a missing migration version instead of silently skipping it', () => {
    expect(() =>
      defineMigrations([
        { filename: '0001_enable_postgis.sql', sql: 'SELECT 1;' },
        { filename: '0003_create_example.sql', sql: 'SELECT 3;' },
      ]),
    ).toThrow('Migration sequence is not contiguous: expected 0002 but found 0003');
  });

  it('rejects duplicate migration versions', () => {
    expect(() =>
      defineMigrations([
        { filename: '0001_enable_postgis.sql', sql: 'SELECT 1;' },
        { filename: '0001_create_example.sql', sql: 'SELECT 2;' },
      ]),
    ).toThrow('Migration sequence is not contiguous: expected 0002 but found 0001');
  });

  it.each(['1_enable_postgis.sql', '0001-Enable-Postgis.sql', '0000_invalid.sql'])(
    'rejects invalid migration filename %s',
    (filename) => {
      expect(() => defineMigrations([{ filename, sql: 'SELECT 1;' }])).toThrow();
    },
  );

  it('rejects an empty migration', () => {
    expect(() => defineMigrations([{ filename: '0001_enable_postgis.sql', sql: '  \n' }])).toThrow(
      'Migration 0001_enable_postgis.sql must not be empty',
    );
  });

  it('normalizes line endings before calculating checksums', () => {
    const lfMigration = defineMigrations([
      { filename: '0001_enable_postgis.sql', sql: 'SELECT 1;\nSELECT 2;\n' },
    ])[0];
    const crlfMigration = defineMigrations([
      { filename: '0001_enable_postgis.sql', sql: 'SELECT 1;\r\nSELECT 2;\r\n' },
    ])[0];

    expect(lfMigration?.checksum).toBe(crlfMigration?.checksum);
  });
});
