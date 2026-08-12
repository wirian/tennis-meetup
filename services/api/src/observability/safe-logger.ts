import type { LogLevel, RuntimeEnvironment } from '../config/server-config.js';
import type {
  AuthorizationAction,
  AuthorizationDenialReason,
  AuthorizationResourceType,
} from '../authorization/authorization-service.js';

export interface SafeAuthorizationLogRecord {
  action: AuthorizationAction;
  actorUserId: string;
  correlationId: string;
  environment: RuntimeEnvironment;
  event: 'authorization.denied';
  reason: AuthorizationDenialReason;
  resourceType: AuthorizationResourceType;
  status: 403 | 404;
}

export interface SafeRequestLogRecord {
  correlationId: string;
  environment: RuntimeEnvironment;
  event: 'request.completed' | 'request.unexpected_error';
  latencyMs: number;
  route: string;
  status: number;
}

export interface SafeLogger {
  error(record: SafeRequestLogRecord): void;
  info(record: SafeAuthorizationLogRecord | SafeRequestLogRecord): void;
}

export type LogWriter = (line: string) => void;

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: Number.POSITIVE_INFINITY,
};

export function createJsonLogger(
  minimumLevel: LogLevel,
  writer: LogWriter = (line) => {
    process.stdout.write(`${line}\n`);
  },
): SafeLogger {
  return {
    error: (record) => emit('error', record, minimumLevel, writer),
    info: (record) => emit('info', record, minimumLevel, writer),
  };
}

function emit(
  level: 'error' | 'info',
  record: SafeAuthorizationLogRecord | SafeRequestLogRecord,
  minimumLevel: LogLevel,
  writer: LogWriter,
): void {
  if (LOG_LEVEL_PRIORITY[level] < LOG_LEVEL_PRIORITY[minimumLevel]) {
    return;
  }

  writer(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      ...record,
    }),
  );
}
