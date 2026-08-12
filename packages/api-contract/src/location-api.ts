import type { AuthenticatedApiClient } from './authenticated-api-client.js';
import { ApiResponseError, type ApiFieldError } from './eligibility-api.js';

export const travelRadiusOptions = [
  { label: '5 km', value: 5 },
  { label: '10 km', value: 10 },
  { label: '15 km', value: 15 },
  { label: '25 km', value: 25 },
  { label: '50 km', value: 50 },
] as const;

export const defaultTravelRadiusKm = 15 as const;

export type TravelRadiusKm = (typeof travelRadiusOptions)[number]['value'];
export type LocationDraftField = 'areaId' | 'radiusKm';

export interface Area {
  id: string;
  label: string;
}

export interface AreaPage {
  items: Area[];
  nextCursor: string | null;
}

export interface DeviceCoordinates {
  latitude: number;
  longitude: number;
}

export interface LocationPreferenceInput {
  areaId: string;
  radiusKm: TravelRadiusKm;
}

export interface LocationPreference extends LocationPreferenceInput {
  areaLabel: string;
}

export interface LocationPreferenceDraft {
  area: Area | null;
  radiusKm: TravelRadiusKm | null;
}

export interface LocationDraftFieldError {
  field: LocationDraftField;
  message: string;
}

export type LocationDraftValidationResult =
  | { fieldErrors: LocationDraftFieldError[]; kind: 'invalid' }
  | { input: LocationPreferenceInput; kind: 'valid' };

export interface LocationApi {
  replaceCurrentPreference(input: LocationPreferenceInput): Promise<LocationPreference>;
  resolveArea(coordinates: DeviceCoordinates): Promise<Area | null>;
  searchAreas(query: string, cursor?: string | null, limit?: number): Promise<AreaPage>;
}

const validRadiusValues = new Set<number>(travelRadiusOptions.map((option) => option.value));

export function createLocationApi(client: AuthenticatedApiClient): LocationApi {
  return {
    replaceCurrentPreference: async (input) => {
      const response = await client.request('/me/profile/location', {
        body: JSON.stringify(input),
        headers: { 'Content-Type': 'application/json' },
        method: 'PUT',
      });

      if (!response.ok) {
        throw await readApiResponseError(response);
      }

      return readLocationPreference(await readJson(response));
    },
    resolveArea: async (coordinates) => {
      const response = await client.request('/locations/resolve', {
        body: JSON.stringify(coordinates),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      });

      if (response.status === 422) {
        return null;
      }

      if (!response.ok) {
        throw await readApiResponseError(response);
      }

      return readArea(await readJson(response));
    },
    searchAreas: async (query, cursor = null, limit = 20) => {
      const search = new URLSearchParams({ limit: String(limit), query });

      if (cursor) {
        search.set('cursor', cursor);
      }

      const response = await client.request(`/locations/areas?${search.toString()}`);

      if (!response.ok) {
        throw await readApiResponseError(response);
      }

      return readAreaPage(await readJson(response));
    },
  };
}

export function validateLocationPreferenceDraft(
  draft: LocationPreferenceDraft,
): LocationDraftValidationResult {
  const fieldErrors: LocationDraftFieldError[] = [];

  if (!draft.area || !/^area_[a-z0-9-]+$/.test(draft.area.id)) {
    fieldErrors.push({ field: 'areaId', message: 'Choose a Melbourne pilot area.' });
  }

  if (draft.radiusKm === null || !validRadiusValues.has(draft.radiusKm)) {
    fieldErrors.push({
      field: 'radiusKm',
      message: 'Choose a travel radius of 5, 10, 15, 25, or 50 km.',
    });
  }

  if (fieldErrors.length > 0 || !draft.area || draft.radiusKm === null) {
    return { fieldErrors, kind: 'invalid' };
  }

  return {
    input: { areaId: draft.area.id, radiusKm: draft.radiusKm },
    kind: 'valid',
  };
}

function readAreaPage(value: unknown): AreaPage {
  if (
    !isRecord(value) ||
    !Array.isArray(value.items) ||
    (value.nextCursor !== null && typeof value.nextCursor !== 'string')
  ) {
    throw new ApiResponseError(502);
  }

  return {
    items: value.items.map(readArea),
    nextCursor: value.nextCursor,
  };
}

function readArea(value: unknown): Area {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.label !== 'string') {
    throw new ApiResponseError(502);
  }

  return { id: value.id, label: value.label };
}

export function readLocationPreference(value: unknown): LocationPreference {
  if (
    !isRecord(value) ||
    typeof value.areaId !== 'string' ||
    typeof value.areaLabel !== 'string' ||
    !isTravelRadiusKm(value.radiusKm)
  ) {
    throw new ApiResponseError(502);
  }

  return {
    areaId: value.areaId,
    areaLabel: value.areaLabel,
    radiusKm: value.radiusKm,
  };
}

async function readApiResponseError(response: Response): Promise<ApiResponseError> {
  try {
    const value = (await response.json()) as unknown;
    return new ApiResponseError(response.status, readFieldErrors(value));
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

function isTravelRadiusKm(value: unknown): value is TravelRadiusKm {
  return typeof value === 'number' && validRadiusValues.has(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
