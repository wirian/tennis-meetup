import { describe, expect, it } from 'vitest';

import { supportedPlatforms } from './index.js';

describe('domain foundation', () => {
  it('defines the approved client platforms', () => {
    expect(supportedPlatforms).toEqual(['web', 'ios', 'android']);
  });
});
