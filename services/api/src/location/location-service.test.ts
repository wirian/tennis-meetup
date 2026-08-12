import { describe, expect, it, vi } from 'vitest';

import { createAuthorizationService } from '../authorization/authorization-service.js';
import { ResourceNotVisibleError } from '../authorization/errors.js';
import type { ProfileRepository } from '../profile/profile-repository.js';
import { RequestValidationError } from '../validation/request-validation.js';
import { LocationNotSupportedError } from './errors.js';
import type { LocationRepository } from './location-repository.js';
import { createLocationService } from './location-service.js';

const actorUserId = 'usr_0123456789abcdef0123456789abcdef';
const profileId = 'prf_0123456789abcdef0123456789abcdef';

describe('location service', () => {
  it('persists only an approved area ID and radius for the authenticated owner', async () => {
    const locations = createLocations();
    const service = createLocationService(
      locations,
      createProfiles(),
      createAuthorizationService({ recordDenied: vi.fn() }),
    );

    await expect(
      service.replaceOwnPreference(updateContext(), {
        areaId: 'area_hawthorn',
        radiusKm: 15,
      }),
    ).resolves.toEqual({ areaId: 'area_hawthorn', areaLabel: 'Hawthorn', radiusKm: 15 });
    expect(locations.upsertPreference).toHaveBeenCalledWith(profileId, {
      areaId: 'area_hawthorn',
      radiusKm: 15,
    });
  });

  it('does not persist transient coordinates while resolving an area', async () => {
    const locations = createLocations();
    const service = createLocationService(
      locations,
      createProfiles(),
      createAuthorizationService({ recordDenied: vi.fn() }),
    );
    const coordinates = { latitude: -37.845076, longitude: 144.960792 };

    await expect(service.resolveArea(coordinates)).resolves.toEqual({
      id: 'area_albert-park',
      label: 'Albert Park',
    });
    expect(locations.resolveArea).toHaveBeenCalledWith(coordinates);
    expect(locations.upsertPreference).not.toHaveBeenCalled();
  });

  it('returns a recoverable error when device coordinates do not resolve', async () => {
    const locations = createLocations();
    locations.resolveArea.mockResolvedValue(null);
    const service = createLocationService(
      locations,
      createProfiles(),
      createAuthorizationService({ recordDenied: vi.fn() }),
    );

    await expect(
      service.resolveArea({ latitude: -38.1499, longitude: 144.3617 }),
    ).rejects.toBeInstanceOf(LocationNotSupportedError);
  });

  it('rejects a retired or unknown area without changing the preference', async () => {
    const locations = createLocations();
    locations.upsertPreference.mockResolvedValue(null);
    const service = createLocationService(
      locations,
      createProfiles(),
      createAuthorizationService({ recordDenied: vi.fn() }),
    );

    await expect(
      service.replaceOwnPreference(updateContext(), {
        areaId: 'area_retired',
        radiusKm: 15,
      }),
    ).rejects.toBeInstanceOf(RequestValidationError);
  });

  it('requires an existing profile owned by the authenticated user', async () => {
    const locations = createLocations();
    const profiles = createProfiles();
    profiles.findByUserId.mockResolvedValue(null);
    const service = createLocationService(
      locations,
      profiles,
      createAuthorizationService({ recordDenied: vi.fn() }),
    );

    await expect(service.getOwnPreference(readContext())).rejects.toBeInstanceOf(
      ResourceNotVisibleError,
    );
    expect(locations.findPreferenceByProfileId).not.toHaveBeenCalled();
  });

  it('returns stable cursor pagination without exposing catalogue geometry', async () => {
    const locations = createLocations();
    locations.searchAreas.mockResolvedValue([
      { id: 'area_albert-park', label: 'Albert Park' },
      { id: 'area_carlton', label: 'Carlton' },
    ]);
    const service = createLocationService(
      locations,
      createProfiles(),
      createAuthorizationService({ recordDenied: vi.fn() }),
    );

    const page = await service.searchAreas({ afterId: null, limit: 1, query: 'ar' });

    expect(page.items).toEqual([{ id: 'area_albert-park', label: 'Albert Park' }]);
    expect(page.nextCursor).toBeTypeOf('string');
    expect(JSON.stringify(page)).not.toMatch(/centroid|coverage|latitude|longitude|source/i);
    expect(locations.searchAreas).toHaveBeenCalledWith('ar', null, 2);
  });
});

function createLocations(): LocationRepository &
  Record<keyof LocationRepository, ReturnType<typeof vi.fn>> {
  return {
    findPreferenceByProfileId: vi.fn().mockResolvedValue(null),
    resolveArea: vi.fn().mockResolvedValue({ id: 'area_albert-park', label: 'Albert Park' }),
    searchAreas: vi.fn().mockResolvedValue([]),
    upsertPreference: vi.fn().mockResolvedValue({
      areaId: 'area_hawthorn',
      areaLabel: 'Hawthorn',
      radiusKm: 15,
    }),
  };
}

function createProfiles(): ProfileRepository & {
  findByUserId: ReturnType<typeof vi.fn>;
  upsertForUser: ReturnType<typeof vi.fn>;
} {
  const repository = {
    findByUserId: vi.fn().mockResolvedValue({
      ownerUserId: actorUserId,
      resource: {
        createdAt: new Date('2026-08-12T00:00:00.000Z'),
        displayName: 'Alex',
        id: profileId,
        skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
        updatedAt: new Date('2026-08-12T01:00:00.000Z'),
        userId: actorUserId,
        utr: null,
      },
    }),
    upsertForUser: vi.fn(),
  };

  return repository as unknown as ProfileRepository & {
    findByUserId: ReturnType<typeof vi.fn>;
    upsertForUser: ReturnType<typeof vi.fn>;
  };
}

function readContext() {
  return {
    action: 'PROFILE_READ' as const,
    actorUserId,
    correlationId: 'corr_location_read',
    resourceType: 'PROFILE' as const,
  };
}

function updateContext() {
  return { ...readContext(), action: 'PROFILE_UPDATE' as const };
}
