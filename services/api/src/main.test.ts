import { describe, expect, it } from 'vitest';

import { apiShell } from './main.js';

describe('API foundation shell', () => {
  it('identifies the approved API boundary', () => {
    expect(apiShell).toEqual({
      name: 'Tennis Meetup API',
      basePath: '/api/v1',
    });
  });
});
