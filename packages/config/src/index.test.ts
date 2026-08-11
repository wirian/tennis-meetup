import { describe, expect, it } from 'vitest';

import { getRequiredConfig } from './index.js';

describe('configuration foundation', () => {
  it('returns a configured value', () => {
    expect(getRequiredConfig({ API_PORT: '3001' }, 'API_PORT')).toBe('3001');
  });

  it('fails clearly when a value is missing', () => {
    expect(() => getRequiredConfig({}, 'DATABASE_URL')).toThrow(
      'Missing required configuration: DATABASE_URL',
    );
  });
});
