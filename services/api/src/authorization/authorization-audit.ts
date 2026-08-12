import type {
  AuthorizationAuditSink,
  AuthorizationDenialAuditEvent,
} from './authorization-service.js';
import type { RuntimeEnvironment } from '../config/server-config.js';
import type { SafeLogger } from '../observability/safe-logger.js';

export function createAuthorizationAudit(options: {
  environment: RuntimeEnvironment;
  logger: SafeLogger;
}): AuthorizationAuditSink {
  return {
    recordDenied: (event: AuthorizationDenialAuditEvent) => {
      options.logger.info({
        ...event,
        environment: options.environment,
        event: 'authorization.denied',
      });
    },
  };
}
