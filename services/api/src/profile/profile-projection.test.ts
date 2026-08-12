import { describe, expect, it } from 'vitest';

import { toOwnPlayerProfileView, toPlayerMatchView } from './profile-projection.js';
import type { PlayerProfile } from './types.js';

describe('profile projections', () => {
  it('returns the approved own-profile aggregate with unfinished sections empty', () => {
    expect(toOwnPlayerProfileView(profile())).toEqual({
      areaLabel: null,
      availabilityWindows: [],
      displayName: 'Alex',
      id: 'prf_0123456789abcdef0123456789abcdef',
      location: null,
      preferredCourtIds: [],
      preferredCourts: [],
      skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
      updatedAt: '2026-08-12T01:00:00.000Z',
      utr: 4.2,
    });
  });

  it('returns only the approved approximate area and radius in the own profile', () => {
    const view = toOwnPlayerProfileView(profile(), {
      areaId: 'area_hawthorn',
      areaLabel: 'Hawthorn',
      radiusKm: 15,
    });

    expect(view).toMatchObject({
      areaLabel: 'Hawthorn',
      location: { areaId: 'area_hawthorn', areaLabel: 'Hawthorn', radiusKm: 15 },
    });
    expect(JSON.stringify(view)).not.toMatch(/latitude|longitude|centroid|coverage|source/i);
  });

  it('projects only authenticated matching fields for peers', () => {
    const view = toPlayerMatchView(profile());

    expect(view).toEqual({
      displayName: 'Alex',
      skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
      utr: 4.2,
    });
    expect(JSON.stringify(view)).not.toMatch(/userId|profileId|contact|location|auth/i);
  });
});

function profile(): PlayerProfile {
  return {
    createdAt: new Date('2026-08-12T00:00:00.000Z'),
    displayName: 'Alex',
    id: 'prf_0123456789abcdef0123456789abcdef',
    skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
    updatedAt: new Date('2026-08-12T01:00:00.000Z'),
    userId: 'usr_0123456789abcdef0123456789abcdef',
    utr: 4.2,
  };
}
