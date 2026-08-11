import { describe, expect, it } from 'vitest';

import { mobileShell } from './main.js';

describe('mobile foundation shell', () => {
  it('identifies the iOS and Android boundary', () => {
    expect(mobileShell).toEqual({
      name: 'Tennis Meetup mobile',
      platforms: ['ios', 'android'],
    });
  });
});
