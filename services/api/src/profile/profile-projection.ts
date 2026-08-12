import type { LocationPreference } from '../location/types.js';
import type { OwnPlayerProfileView, PlayerMatchView, PlayerProfile } from './types.js';

export function toOwnPlayerProfileView(
  profile: PlayerProfile,
  location: LocationPreference | null = null,
): OwnPlayerProfileView {
  return {
    areaLabel: location?.areaLabel ?? null,
    availabilityWindows: [],
    displayName: profile.displayName,
    id: profile.id,
    location,
    preferredCourtIds: [],
    preferredCourts: [],
    skill: { ...profile.skill },
    updatedAt: profile.updatedAt.toISOString(),
    utr: profile.utr,
  };
}

export function toPlayerMatchView(profile: PlayerProfile): PlayerMatchView {
  return {
    displayName: profile.displayName,
    skill: { ...profile.skill },
    utr: profile.utr,
  };
}
