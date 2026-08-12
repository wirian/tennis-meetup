export type RuntimeEnvironment = 'development' | 'test' | 'staging' | 'production';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

export interface ServerConfig {
  environment: RuntimeEnvironment;
  host: string;
  logLevel: LogLevel;
  port: number;
}

const DEFAULT_HOST = '0.0.0.0';
const DEFAULT_PORT = 3001;

export function loadServerConfig(
  values: Readonly<Record<string, string | undefined>> = process.env,
): ServerConfig {
  return {
    environment: parseEnvironment(values.NODE_ENV),
    host: values.API_HOST?.trim() || DEFAULT_HOST,
    logLevel: parseLogLevel(values.LOG_LEVEL),
    port: parsePort(values.API_PORT),
  };
}

function parseEnvironment(value: string | undefined): RuntimeEnvironment {
  if (!value) {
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

  throw new Error(`Unsupported NODE_ENV for API configuration: ${value}`);
}

function parseLogLevel(value: string | undefined): LogLevel {
  if (!value) {
    return 'info';
  }

  if (
    value === 'debug' ||
    value === 'info' ||
    value === 'warn' ||
    value === 'error' ||
    value === 'silent'
  ) {
    return value;
  }

  throw new Error(`Unsupported LOG_LEVEL: ${value}`);
}

function parsePort(value: string | undefined): number {
  if (!value) {
    return DEFAULT_PORT;
  }

  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('API_PORT must be an integer between 1 and 65535');
  }

  return port;
}
