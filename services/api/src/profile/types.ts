import type { LocationPreference } from '../location/types.js';

export const skillValues = ['BEGINNER', 'DEVELOPING', 'INTERMEDIATE', 'ADVANCED'] as const;

export type SkillValue = (typeof skillValues)[number];

export interface SelfReportedSkill {
  scale: 'SELF_REPORTED_V1';
  value: SkillValue;
}

export interface PlayerProfileInput {
  displayName: string;
  skill: SelfReportedSkill;
  utr: number | null;
}

export interface PlayerProfile extends PlayerProfileInput {
  createdAt: Date;
  id: string;
  updatedAt: Date;
  userId: string;
}

export interface OwnPlayerProfileView extends PlayerProfileInput {
  areaLabel: string | null;
  availabilityWindows: [];
  id: string;
  location: LocationPreference | null;
  preferredCourtIds: [];
  preferredCourts: [];
  updatedAt: string;
}

export interface PlayerMatchView {
  displayName: string;
  skill: SelfReportedSkill;
  utr: number | null;
}
