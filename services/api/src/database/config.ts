export type DatabaseEnvironment = 'development' | 'test' | 'staging' | 'production';

export interface DatabaseConfig {
  connectionString: string;
  environment: DatabaseEnvironment;
  maxConnections: number;
}

const DEFAULT_POOL_SIZE = 10;
const TEST_POOL_SIZE = 2;
const MAX_POOL_SIZE = 50;

export function loadDatabaseConfig(
  values: Readonly<Record<string, string | undefined>> = process.env,
): DatabaseConfig {
  const environment = parseEnvironment(values.NODE_ENV);
  const connectionVariable = environment === 'test' ? 'TEST_DATABASE_URL' : 'DATABASE_URL';
  const connectionString = requireValue(values, connectionVariable);

  validatePostgresUrl(connectionString, connectionVariable);

  if (environment === 'test' && values.DATABASE_URL === connectionString) {
    throw new Error('TEST_DATABASE_URL must not be the same as DATABASE_URL');
  }

  return {
    connectionString,
    environment,
    maxConnections: parsePoolSize(values.DATABASE_POOL_MAX, environment),
  };
}

function parseEnvironment(value: string | undefined): DatabaseEnvironment {
  if (value === undefined || value === '') {
    return 'development';
  }

  if (
    value === 'development' ||
    value === 'test' ||
    value === 'staging' ||
    value === 'production'
  ) {
    return value;
  }

  throw new Error(`Unsupported NODE_ENV for database configuration: ${value}`);
}

function parsePoolSize(value: string | undefined, environment: DatabaseEnvironment): number {
  if (value === undefined || value === '') {
    return environment === 'test' ? TEST_POOL_SIZE : DEFAULT_POOL_SIZE;
  }

  const poolSize = Number(value);

  if (!Number.isInteger(poolSize) || poolSize < 1 || poolSize > MAX_POOL_SIZE) {
    throw new Error(`DATABASE_POOL_MAX must be an integer between 1 and ${MAX_POOL_SIZE}`);
  }

  return poolSize;
}

function requireValue(values: Readonly<Record<string, string | undefined>>, key: string): string {
  const value = values[key]?.trim();

  if (!value) {
    throw new Error(`Missing required database configuration: ${key}`);
  }

  return value;
}

function validatePostgresUrl(value: string, variableName: string): void {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${variableName} must be a valid PostgreSQL connection URL`);
  }

  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error(`${variableName} must use the postgres or postgresql protocol`);
  }

  if (!url.hostname || !url.pathname || url.pathname === '/') {
    throw new Error(`${variableName} must include a host and database name`);
  }
}
