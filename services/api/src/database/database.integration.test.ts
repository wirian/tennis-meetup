import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { cleanupTestDatabase } from './test-cleanup.js';
import { loadDatabaseConfig } from './config.js';
import { runMigrations } from './migration-runner.js';
import { createDatabasePool } from './pool.js';
import { readPostgisVersion } from './postgis.js';
import { PostgresUserRepository } from '../auth/user-repository.js';
import { PostgresEligibilityRepository } from '../eligibility/eligibility-repository.js';
import { PostgresLocationRepository } from '../location/location-repository.js';
import { PostgresProfileRepository } from '../profile/profile-repository.js';

const config = loadDatabaseConfig({ ...process.env, NODE_ENV: 'test' });
const pool = createDatabasePool(config);
const migrationDirectory = resolve(process.cwd(), 'migrations');
let databaseReady = false;

describe('PostgreSQL/PostGIS foundation', () => {
  beforeAll(async () => {
    await runMigrations(pool, migrationDirectory);
    databaseReady = true;
  });

  afterAll(async () => {
    if (databaseReady) {
      await pool.query('DROP TABLE IF EXISTS tm002_fixture');
    }

    await pool.end();
  });

  it('enables PostGIS and records the initial migration', async () => {
    const version = await readPostgisVersion(pool);
    const migration = await pool.query<{ version: number }>(
      'SELECT version FROM schema_migrations WHERE version = 1',
    );

    expect(version.length).toBeGreaterThan(0);
    expect(migration.rows).toEqual([{ version: 1 }]);
  });

  it('can run repeatedly without reapplying migrations', async () => {
    const result = await runMigrations(pool, migrationDirectory);

    expect(result.alreadyApplied).toBe(5);
    expect(result.applied).toEqual([]);
  });

  it('maps one provider identity to one opaque internal User', async () => {
    const users = new PostgresUserRepository(pool);
    const identity = {
      issuer: 'https://test-project.supabase.co/auth/v1',
      subject: 'provider-user-id',
    };

    const first = await users.resolveByExternalIdentity(identity);
    const second = await users.resolveByExternalIdentity(identity);
    const stored = await pool.query<{ external_subject: string }>(
      'SELECT external_subject FROM users WHERE id = $1',
      [first.id],
    );

    expect(first.id).toMatch(/^usr_[0-9a-f]{32}$/);
    expect(second.id).toBe(first.id);
    expect(first.eligibilityStatus).toBe('REQUIRED');
    expect(stored.rows).toEqual([{ external_subject: 'provider-user-id' }]);
  });

  it('records one privacy-minimal eligibility audit event and exposes it at sign-in', async () => {
    const users = new PostgresUserRepository(pool);
    const eligibility = new PostgresEligibilityRepository(pool);
    const identity = {
      issuer: 'https://test-project.supabase.co/auth/v1',
      subject: 'eligible-provider-user-id',
    };
    const user = await users.resolveByExternalIdentity(identity);

    const first = await eligibility.recordFirstDecision({
      method: 'SELF_ATTESTATION',
      status: 'ELIGIBLE',
      userId: user.id,
    });
    const repeated = await eligibility.recordFirstDecision({
      method: 'SELF_ATTESTATION',
      status: 'ELIGIBLE',
      userId: user.id,
    });
    const refreshedUser = await users.resolveByExternalIdentity(identity);
    const auditRows = await pool.query<{
      method: string;
      status: string;
    }>(
      `
        SELECT status, method
        FROM eligibility_audit_events
        WHERE user_id = $1
      `,
      [user.id],
    );
    const evidenceColumns = await pool.query<{ column_name: string }>(
      `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'eligibility_audit_events'
          AND column_name IN ('date_of_birth', 'identity_document', 'identity_document_url')
      `,
    );

    expect(first.created).toBe(true);
    expect(repeated.created).toBe(false);
    expect(repeated.decision.recordedAt).toEqual(first.decision.recordedAt);
    expect(refreshedUser.eligibilityStatus).toBe('ELIGIBLE');
    expect(auditRows.rows).toEqual([{ method: 'SELF_ATTESTATION', status: 'ELIGIBLE' }]);
    expect(evidenceColumns.rows).toEqual([]);
  });

  it('creates and updates one constrained core profile per authenticated user', async () => {
    const users = new PostgresUserRepository(pool);
    const profiles = new PostgresProfileRepository(pool);
    const user = await users.resolveByExternalIdentity({
      issuer: 'https://test-project.supabase.co/auth/v1',
      subject: 'profile-provider-user-id',
    });

    const created = await profiles.upsertForUser(user.id, {
      displayName: 'Alex',
      skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
      utr: 4.2,
    });
    const updated = await profiles.upsertForUser(user.id, {
      displayName: 'Casey',
      skill: { scale: 'SELF_REPORTED_V1', value: 'DEVELOPING' },
      utr: null,
    });
    const loaded = await profiles.findByUserId(user.id);
    const count = await pool.query<{ count: string }>(
      'SELECT count(*) FROM player_profiles WHERE user_id = $1',
      [user.id],
    );

    expect(created.id).toMatch(/^prf_[0-9a-f]{32}$/);
    expect(updated.id).toBe(created.id);
    expect(loaded?.ownerUserId).toBe(user.id);
    expect(loaded?.resource).toMatchObject({
      displayName: 'Casey',
      skill: { scale: 'SELF_REPORTED_V1', value: 'DEVELOPING' },
      utr: null,
    });
    expect(count.rows).toEqual([{ count: '1' }]);
  });

  it('resolves and stores only a curated Melbourne area and approved travel radius', async () => {
    const users = new PostgresUserRepository(pool);
    const profiles = new PostgresProfileRepository(pool);
    const locations = new PostgresLocationRepository(pool);
    const user = await users.resolveByExternalIdentity({
      issuer: 'https://test-project.supabase.co/auth/v1',
      subject: 'location-provider-user-id',
    });
    const profile = await profiles.upsertForUser(user.id, {
      displayName: 'Taylor',
      skill: { scale: 'SELF_REPORTED_V1', value: 'DEVELOPING' },
      utr: null,
    });

    const resolved = await locations.resolveArea({
      latitude: -37.845076,
      longitude: 144.960792,
    });
    const saved = await locations.upsertPreference(profile.id, {
      areaId: 'area_albert-park',
      radiusKm: 15,
    });
    const loaded = await locations.findPreferenceByProfileId(profile.id);
    const coordinateColumns = await pool.query<{ column_name: string }>(
      `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'player_location_preferences'
          AND column_name IN ('latitude', 'longitude', 'coordinates', 'exact_address')
      `,
    );

    expect(resolved).toEqual({ id: 'area_albert-park', label: 'Albert Park' });
    expect(saved).toEqual({
      areaId: 'area_albert-park',
      areaLabel: 'Albert Park',
      radiusKm: 15,
    });
    expect(loaded).toEqual(saved);
    expect(coordinateColumns.rows).toEqual([]);
  });

  it('cleans application fixtures without deleting migration metadata', async () => {
    await pool.query(
      'CREATE TABLE IF NOT EXISTS tm002_fixture (id integer GENERATED ALWAYS AS IDENTITY)',
    );
    await pool.query('INSERT INTO tm002_fixture DEFAULT VALUES');

    const cleanedTables = await cleanupTestDatabase(pool, config);
    const fixtureCount = await pool.query<{ count: string }>('SELECT count(*) FROM tm002_fixture');
    const migrationCount = await pool.query<{ count: string }>(
      'SELECT count(*) FROM schema_migrations',
    );

    expect(cleanedTables).toContain('tm002_fixture');
    expect(fixtureCount.rows[0]?.count).toBe('0');
    expect(migrationCount.rows[0]?.count).toBe('5');
  });

  it('rolls back a failed migration and leaves no version record', async () => {
    const temporaryDirectory = await mkdtemp(join(tmpdir(), 'tennis-meetup-migrations-'));

    try {
      const initialSql = await readFile(
        join(migrationDirectory, '0001_enable_postgis.sql'),
        'utf8',
      );
      const usersSql = await readFile(join(migrationDirectory, '0002_create_users.sql'), 'utf8');
      const eligibilitySql = await readFile(
        join(migrationDirectory, '0003_create_eligibility_audit_events.sql'),
        'utf8',
      );
      const profilesSql = await readFile(
        join(migrationDirectory, '0004_create_player_profiles.sql'),
        'utf8',
      );
      const locationsSql = await readFile(
        join(migrationDirectory, '0005_create_location_preferences.sql'),
        'utf8',
      );
      await writeFile(join(temporaryDirectory, '0001_enable_postgis.sql'), initialSql);
      await writeFile(join(temporaryDirectory, '0002_create_users.sql'), usersSql);
      await writeFile(
        join(temporaryDirectory, '0003_create_eligibility_audit_events.sql'),
        eligibilitySql,
      );
      await writeFile(join(temporaryDirectory, '0004_create_player_profiles.sql'), profilesSql);
      await writeFile(
        join(temporaryDirectory, '0005_create_location_preferences.sql'),
        locationsSql,
      );
      await writeFile(
        join(temporaryDirectory, '0006_intentional_failure.sql'),
        'CREATE TABLE tm002_rollback_probe (id integer);\nSELECT tm002_missing_function();\n',
      );

      await expect(runMigrations(pool, temporaryDirectory)).rejects.toThrow(
        'Migration 0006_intentional_failure.sql failed and was rolled back',
      );

      const table = await pool.query<{ relation: string | null }>(
        "SELECT to_regclass('public.tm002_rollback_probe')::text AS relation",
      );
      const migration = await pool.query<{ count: string }>(
        'SELECT count(*) FROM schema_migrations WHERE version = 6',
      );

      expect(table.rows[0]?.relation).toBeNull();
      expect(migration.rows[0]?.count).toBe('0');
    } finally {
      await rm(temporaryDirectory, { force: true, recursive: true });
    }
  });
});
