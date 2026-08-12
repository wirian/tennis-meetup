import { describe, expect, it } from 'vitest';

import { createProfileId } from './profile-repository.js';

describe('createProfileId', () => {
  it('creates an opaque profile ID independent of the user ID', () => {
    expect(createProfileId()).toMatch(/^prf_[0-9a-f]{32}$/);
    expect(createProfileId()).not.toBe(createProfileId());
  });
});
