import { describe, expect, it } from 'vitest';

import { createUserId } from './user-repository.js';

describe('createUserId', () => {
  it('creates an opaque application ID independent of the provider subject', () => {
    expect(createUserId()).toMatch(/^usr_[0-9a-f]{32}$/);
    expect(createUserId()).not.toBe(createUserId());
  });
});
