import { describe, expect, it } from 'vitest';

import { apiBasePath, apiVersion } from './index.js';

describe('API contract foundation', () => {
  it('defines the approved API version boundary', () => {
    expect(apiVersion).toBe('v1');
    expect(apiBasePath).toBe('/api/v1');
  });
});
