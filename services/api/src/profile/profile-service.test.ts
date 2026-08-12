import { describe, expect, it, vi } from 'vitest';

import { createAuthorizationService } from '../authorization/authorization-service.js';
import { ResourceNotVisibleError } from '../authorization/errors.js';
import { createProfileService } from './profile-service.js';
import type { PlayerProfile } from './types.js';

const actorUserId = 'usr_0123456789abcdef0123456789abcdef';

describe('profile service', () => {
  it('returns only a profile owned by the current actor', async () => {
    const profile = createProfile();
    const repository = {
      findByUserId: vi.fn().mockResolvedValue({ ownerUserId: actorUserId, resource: profile }),
      upsertForUser: vi.fn(),
    };
    const service = createProfileService(
      repository,
      createAuthorizationService({ recordDenied: vi.fn() }),
    );

    await expect(service.getOwnProfile(readContext())).resolves.toBe(profile);
    expect(repository.findByUserId).toHaveBeenCalledWith(actorUserId);
  });

  it('returns the same private not-found outcome for missing or foreign profile data', async () => {
    const audit = { recordDenied: vi.fn() };
    const missing = createProfileService(
      { findByUserId: vi.fn().mockResolvedValue(null), upsertForUser: vi.fn() },
      createAuthorizationService(audit),
    );
    const foreign = createProfileService(
      {
        findByUserId: vi.fn().mockResolvedValue({
          ownerUserId: 'usr_fedcba9876543210fedcba9876543210',
          resource: createProfile(),
        }),
        upsertForUser: vi.fn(),
      },
      createAuthorizationService(audit),
    );

    await expect(missing.getOwnProfile(readContext())).rejects.toBeInstanceOf(
      ResourceNotVisibleError,
    );
    await expect(foreign.getOwnProfile(readContext())).rejects.toBeInstanceOf(
      ResourceNotVisibleError,
    );
    expect(audit.recordDenied).toHaveBeenCalledTimes(2);
  });

  it('creates a core profile using only the authenticated actor ID', async () => {
    const input = {
      displayName: 'Alex',
      skill: { scale: 'SELF_REPORTED_V1' as const, value: 'INTERMEDIATE' as const },
      utr: 4.2,
    };
    const repository = {
      findByUserId: vi.fn().mockResolvedValue(null),
      upsertForUser: vi.fn().mockResolvedValue(createProfile()),
    };
    const service = createProfileService(
      repository,
      createAuthorizationService({ recordDenied: vi.fn() }),
    );

    await service.replaceOwnProfile(updateContext(), input);

    expect(repository.upsertForUser).toHaveBeenCalledWith(actorUserId, input);
  });

  it('authorizes an existing owner before replacing only core fields', async () => {
    const profile = createProfile();
    const input = { ...profile, displayName: 'Updated' };
    const repository = {
      findByUserId: vi.fn().mockResolvedValue({ ownerUserId: actorUserId, resource: profile }),
      upsertForUser: vi.fn().mockResolvedValue({ ...profile, displayName: 'Updated' }),
    };
    const service = createProfileService(
      repository,
      createAuthorizationService({ recordDenied: vi.fn() }),
    );

    await service.replaceOwnProfile(updateContext(), {
      displayName: input.displayName,
      skill: input.skill,
      utr: input.utr,
    });

    expect(repository.upsertForUser).toHaveBeenCalledWith(actorUserId, {
      displayName: 'Updated',
      skill: profile.skill,
      utr: profile.utr,
    });
  });
});

function createProfile(): PlayerProfile {
  return {
    createdAt: new Date('2026-08-12T00:00:00.000Z'),
    displayName: 'Alex',
    id: 'prf_0123456789abcdef0123456789abcdef',
    skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
    updatedAt: new Date('2026-08-12T01:00:00.000Z'),
    userId: actorUserId,
    utr: 4.2,
  };
}

function readContext() {
  return {
    action: 'PROFILE_READ' as const,
    actorUserId,
    correlationId: 'corr_profile_read',
    resourceType: 'PROFILE' as const,
  };
}

function updateContext() {
  return { ...readContext(), action: 'PROFILE_UPDATE' as const };
}
