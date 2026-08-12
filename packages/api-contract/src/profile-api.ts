import type { AuthenticatedApiClient } from './authenticated-api-client.js';
import { ApiResponseError, type ApiFieldError } from './eligibility-api.js';
import { readLocationPreference, type LocationPreference } from './location-api.js';

export const profileSkillOptions = [
  {
    description: 'I am learning the basics and building short rallies.',
    label: 'Beginner',
    value: 'BEGINNER',
  },
  {
    description: 'I can serve, rally, keep score, and play casual sets.',
    label: 'Developing',
    value: 'DEVELOPING',
  },
  {
    description: 'I can sustain rallies and play full matches consistently.',
    label: 'Intermediate',
    value: 'INTERMEDIATE',
  },
  {
    description: 'I use reliable strokes and tactics in regular competitive play.',
    label: 'Advanced',
    value: 'ADVANCED',
  },
] as const;

export type ProfileSkillValue = (typeof profileSkillOptions)[number]['value'];
export type ProfileDraftField = 'displayName' | 'skill' | 'utr';

export interface SelfReportedSkill {
  scale: 'SELF_REPORTED_V1';
  value: ProfileSkillValue;
}

export interface PlayerProfileInput {
  displayName: string;
  skill: SelfReportedSkill;
  utr: number | null;
}

export interface PlayerProfile extends PlayerProfileInput {
  areaLabel: string | null;
  availabilityWindows: unknown[];
  id: string;
  location: LocationPreference | null;
  preferredCourtIds: string[];
  preferredCourts: unknown[];
  updatedAt: string;
}

export interface PlayerProfileDraft {
  displayName: string;
  skill: ProfileSkillValue | null;
  utr: string;
}

export interface ProfileDraftFieldError {
  field: ProfileDraftField;
  message: string;
}

export type ProfileDraftValidationResult =
  | { fieldErrors: ProfileDraftFieldError[]; kind: 'invalid' }
  | { input: PlayerProfileInput; kind: 'valid' };

export interface ProfileApi {
  getCurrentProfile(): Promise<PlayerProfile | null>;
  replaceCurrentProfile(input: PlayerProfileInput): Promise<PlayerProfile>;
}

const validSkillValues = new Set<ProfileSkillValue>(
  profileSkillOptions.map((option) => option.value),
);

export function createProfileApi(client: AuthenticatedApiClient): ProfileApi {
  return {
    getCurrentProfile: async () => {
      const response = await client.request('/me/profile');

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw await readApiResponseError(response);
      }

      return readPlayerProfile(await readJson(response));
    },
    replaceCurrentProfile: async (input) => {
      const response = await client.request('/me/profile', {
        body: JSON.stringify(input),
        headers: { 'Content-Type': 'application/json' },
        method: 'PUT',
      });

      if (!response.ok) {
        throw await readApiResponseError(response);
      }

      return readPlayerProfile(await readJson(response));
    },
  };
}

export function validatePlayerProfileDraft(
  draft: PlayerProfileDraft,
): ProfileDraftValidationResult {
  const fieldErrors: ProfileDraftFieldError[] = [];
  const displayName = draft.displayName.trim();
  const displayNameLength = Array.from(displayName).length;

  if (displayNameLength < 1 || displayNameLength > 80) {
    fieldErrors.push({
      field: 'displayName',
      message: 'Enter a display name between 1 and 80 characters.',
    });
  } else if (/[\u0000-\u001f\u007f-\u009f]/u.test(displayName)) {
    fieldErrors.push({
      field: 'displayName',
      message: 'Enter a display name without line breaks or control characters.',
    });
  }

  if (draft.skill === null || !validSkillValues.has(draft.skill)) {
    fieldErrors.push({
      field: 'skill',
      message: 'Choose the level that best describes your current tennis.',
    });
  }

  const utr = parseUtr(draft.utr, fieldErrors);

  if (fieldErrors.length > 0 || draft.skill === null) {
    return { fieldErrors, kind: 'invalid' };
  }

  return {
    input: {
      displayName,
      skill: { scale: 'SELF_REPORTED_V1', value: draft.skill },
      utr,
    },
    kind: 'valid',
  };
}

function parseUtr(value: string, fieldErrors: ProfileDraftFieldError[]): number | null {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return null;
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) {
    fieldErrors.push({
      field: 'utr',
      message: 'Enter UTR using no more than two decimal places, or leave it blank.',
    });
    return null;
  }

  const parsed = Number(trimmed);

  if (parsed < 1 || parsed > 16.5) {
    fieldErrors.push({
      field: 'utr',
      message: 'Enter a UTR from 1.00 to 16.50, or leave it blank.',
    });
    return null;
  }

  return parsed;
}

async function readApiResponseError(response: Response): Promise<ApiResponseError> {
  try {
    const value = (await response.json()) as unknown;
    const fieldErrors = readFieldErrors(value);
    return new ApiResponseError(response.status, fieldErrors);
  } catch {
    return new ApiResponseError(response.status);
  }
}

function readFieldErrors(value: unknown): ApiFieldError[] {
  if (!isRecord(value) || !Array.isArray(value.fieldErrors)) {
    return [];
  }

  return value.fieldErrors.flatMap((item): ApiFieldError[] => {
    if (
      !isRecord(item) ||
      typeof item.code !== 'string' ||
      typeof item.field !== 'string' ||
      typeof item.message !== 'string'
    ) {
      return [];
    }

    return [{ code: item.code, field: item.field, message: item.message }];
  });
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new ApiResponseError(response.status);
  }
}

function readPlayerProfile(value: unknown): PlayerProfile {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.displayName !== 'string' ||
    !isSkill(value.skill) ||
    !isUtr(value.utr) ||
    (value.areaLabel !== null && typeof value.areaLabel !== 'string') ||
    !Array.isArray(value.availabilityWindows) ||
    !Array.isArray(value.preferredCourtIds) ||
    !value.preferredCourtIds.every((item) => typeof item === 'string') ||
    !Array.isArray(value.preferredCourts) ||
    typeof value.updatedAt !== 'string'
  ) {
    throw new ApiResponseError(502);
  }

  return {
    areaLabel: value.areaLabel,
    availabilityWindows: value.availabilityWindows,
    displayName: value.displayName,
    id: value.id,
    location:
      value.location === null || value.location === undefined
        ? null
        : readLocationPreference(value.location),
    preferredCourtIds: value.preferredCourtIds,
    preferredCourts: value.preferredCourts,
    skill: value.skill,
    updatedAt: value.updatedAt,
    utr: value.utr,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSkill(value: unknown): value is SelfReportedSkill {
  return (
    isRecord(value) &&
    value.scale === 'SELF_REPORTED_V1' &&
    typeof value.value === 'string' &&
    validSkillValues.has(value.value as ProfileSkillValue)
  );
}

function isUtr(value: unknown): value is number | null {
  return (
    value === null ||
    (typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= 1 &&
      value <= 16.5 &&
      Math.abs(value * 100 - Math.round(value * 100)) <= Number.EPSILON * 100)
  );
}
