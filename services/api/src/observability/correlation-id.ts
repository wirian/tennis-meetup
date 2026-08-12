import { randomUUID } from 'node:crypto';

export const CORRELATION_ID_HEADER = 'X-Correlation-Id';
export const MAX_CORRELATION_ID_LENGTH = 100;

const SAFE_CORRELATION_ID = /^[A-Za-z0-9._:-]+$/;

export function resolveCorrelationId(value: string | string[] | undefined): string {
  if (
    typeof value === 'string' &&
    value.length <= MAX_CORRELATION_ID_LENGTH &&
    SAFE_CORRELATION_ID.test(value)
  ) {
    return value;
  }

  return randomUUID();
}
