import { describe, expect, it } from 'vitest';

import { MAX_CORRELATION_ID_LENGTH, resolveCorrelationId } from './correlation-id.js';

describe('resolveCorrelationId', () => {
  it('preserves a valid opaque identifier', () => {
    expect(resolveCorrelationId('client-request_123:retry.1')).toBe('client-request_123:retry.1');
  });

  it.each([
    undefined,
    '',
    ['duplicate', 'headers'],
    'contains spaces',
    'contains/slash',
    'x'.repeat(MAX_CORRELATION_ID_LENGTH + 1),
  ])('generates a UUID for an absent or unsafe value', (value) => {
    expect(resolveCorrelationId(value)).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
