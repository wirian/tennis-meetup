import { describe, expect, it } from 'vitest';

import { loadServerConfig } from './server-config.js';

describe('loadServerConfig', () => {
  it('uses safe local defaults', () => {
    expect(loadServerConfig({})).toEqual({
      environment: 'development',
      host: '0.0.0.0',
      logLevel: 'info',
      port: 3001,
    });
  });

  it('parses explicit server configuration', () => {
    expect(
      loadServerConfig({
        API_HOST: '127.0.0.1',
        API_PORT: '4100',
        LOG_LEVEL: 'warn',
        NODE_ENV: 'staging',
      }),
    ).toEqual({
      environment: 'staging',
      host: '127.0.0.1',
      logLevel: 'warn',
      port: 4100,
    });
  });

  it.each(['0', '65536', 'not-a-number', '3.5'])('rejects invalid API_PORT %s', (port) => {
    expect(() => loadServerConfig({ API_PORT: port })).toThrow(
      'API_PORT must be an integer between 1 and 65535',
    );
  });

  it('rejects unsupported environments and log levels', () => {
    expect(() => loadServerConfig({ NODE_ENV: 'preview' })).toThrow('Unsupported NODE_ENV');
    expect(() => loadServerConfig({ LOG_LEVEL: 'verbose' })).toThrow('Unsupported LOG_LEVEL');
  });
});
