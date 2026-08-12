import { describe, expect, it } from 'vitest';

import { loadDatabaseConfig } from './config.js';

const developmentUrl =
  'postgresql://tennis_meetup_dev:local-development-only@127.0.0.1:5432/tennis_meetup_dev';
const testUrl = 'postgresql://tennis_meetup_test:local-test-only@127.0.0.1:5433/tennis_meetup_test';

describe('database configuration', () => {
  it('loads a typed development configuration', () => {
    expect(loadDatabaseConfig({ DATABASE_URL: developmentUrl })).toEqual({
      connectionString: developmentUrl,
      environment: 'development',
      maxConnections: 10,
    });
  });

  it('uses only the dedicated test URL in the test environment', () => {
    expect(
      loadDatabaseConfig({
        DATABASE_POOL_MAX: '3',
        DATABASE_URL: developmentUrl,
        NODE_ENV: 'test',
        TEST_DATABASE_URL: testUrl,
      }),
    ).toEqual({
      connectionString: testUrl,
      environment: 'test',
      maxConnections: 3,
    });
  });

  it('fails when the test database URL is absent', () => {
    expect(() =>
      loadDatabaseConfig({
        DATABASE_URL: developmentUrl,
        NODE_ENV: 'test',
      }),
    ).toThrow('Missing required database configuration: TEST_DATABASE_URL');
  });

  it('rejects reuse of the development URL for tests', () => {
    expect(() =>
      loadDatabaseConfig({
        DATABASE_URL: developmentUrl,
        NODE_ENV: 'test',
        TEST_DATABASE_URL: developmentUrl,
      }),
    ).toThrow('TEST_DATABASE_URL must not be the same as DATABASE_URL');
  });

  it.each(['mysql://localhost/example', 'not-a-url', 'postgresql://localhost'])(
    'rejects invalid database URL %s',
    (databaseUrl) => {
      expect(() => loadDatabaseConfig({ DATABASE_URL: databaseUrl })).toThrow();
    },
  );

  it.each(['0', '1.5', '51', 'many'])('rejects invalid pool size %s', (poolSize) => {
    expect(() =>
      loadDatabaseConfig({
        DATABASE_POOL_MAX: poolSize,
        DATABASE_URL: developmentUrl,
      }),
    ).toThrow('DATABASE_POOL_MAX must be an integer between 1 and 50');
  });
});
