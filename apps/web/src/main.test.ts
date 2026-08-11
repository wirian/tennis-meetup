import { describe, expect, it } from 'vitest';

import { webShell } from './main.js';

describe('web foundation shell', () => {
  it('identifies the web boundary', () => {
    expect(webShell).toEqual({
      name: 'Tennis Meetup web',
      platform: 'web',
    });
  });
});
