import { describe, expect, it } from 'vitest';

import { isNonEmptyString } from './index.js';

describe('validation foundation', () => {
  it('recognizes non-empty text', () => {
    expect(isNonEmptyString('tennis')).toBe(true);
    expect(isNonEmptyString('   ')).toBe(false);
  });
});
