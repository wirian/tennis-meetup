import { describe, expect, it } from 'vitest';

import { createJsonLogger } from './safe-logger.js';

describe('createJsonLogger', () => {
  const record = {
    correlationId: 'corr_test',
    environment: 'test' as const,
    event: 'request.completed' as const,
    latencyMs: 12.5,
    route: '/health/live',
    status: 200,
  };

  it('writes a structured request record', () => {
    const lines: string[] = [];
    const logger = createJsonLogger('info', (line) => lines.push(line));

    logger.info(record);

    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? '')).toMatchObject({ level: 'info', ...record });
  });

  it('honors the configured minimum level', () => {
    const lines: string[] = [];
    const logger = createJsonLogger('error', (line) => lines.push(line));

    logger.info(record);
    logger.error({ ...record, event: 'request.unexpected_error', status: 500 });

    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? '')).toMatchObject({ level: 'error', status: 500 });
  });
});
