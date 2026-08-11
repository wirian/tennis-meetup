import { describe, expect, it } from 'vitest';

import { testId } from './index.js';

describe('test utilities foundation', () => {
  it('creates deterministic fixture identifiers', () => {
    expect(testId('user', 1)).toBe('user_1');
  });
});
