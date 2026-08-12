import { RequestValidationError, type FieldError } from '../validation/request-validation.js';
import {
  travelRadiusKmOptions,
  type AreaSearchInput,
  type DeviceCoordinates,
  type LocationPreferenceInput,
  type TravelRadiusKm,
} from './types.js';

const allowedLocationFields = new Set(['areaId', 'radiusKm']);
const allowedResolutionFields = new Set(['latitude', 'longitude']);
const allowedSearchFields = new Set(['cursor', 'limit', 'query']);

export function readLocationPreferenceInput(body: unknown): LocationPreferenceInput {
  if (!isRecord(body)) {
    throw new RequestValidationError([
      { code: 'INVALID_TYPE', field: 'body', message: 'Provide an area and travel radius.' },
    ]);
  }

  const fieldErrors: FieldError[] = [];
  const areaId = readAreaId(body.areaId, fieldErrors);
  const radiusKm = readRadiusKm(body.radiusKm, fieldErrors);
  rejectUnknownFields(body, allowedLocationFields, fieldErrors);

  if (fieldErrors.length > 0 || areaId === null || radiusKm === null) {
    throw new RequestValidationError(fieldErrors);
  }

  return { areaId, radiusKm };
}

export function readLocationResolutionInput(body: unknown): DeviceCoordinates {
  if (!isRecord(body)) {
    throw new RequestValidationError([
      { code: 'INVALID_TYPE', field: 'body', message: 'Provide device coordinates.' },
    ]);
  }

  const fieldErrors: FieldError[] = [];
  const latitude = readCoordinate(body.latitude, 'latitude', -90, 90, fieldErrors);
  const longitude = readCoordinate(body.longitude, 'longitude', -180, 180, fieldErrors);
  rejectUnknownFields(body, allowedResolutionFields, fieldErrors);

  if (fieldErrors.length > 0 || latitude === null || longitude === null) {
    throw new RequestValidationError(fieldErrors);
  }

  return { latitude, longitude };
}

export function readAreaSearchInput(query: unknown): AreaSearchInput {
  if (!isRecord(query)) {
    throw new RequestValidationError([
      { code: 'INVALID_TYPE', field: 'query', message: 'Enter an area to search for.' },
    ]);
  }

  const fieldErrors: FieldError[] = [];
  const searchQuery = readSearchQuery(query.query, fieldErrors);
  const limit = readLimit(query.limit, fieldErrors);
  const afterId = readCursor(query.cursor, fieldErrors);
  rejectUnknownFields(query, allowedSearchFields, fieldErrors);

  if (fieldErrors.length > 0 || searchQuery === null || limit === null) {
    throw new RequestValidationError(fieldErrors);
  }

  return { afterId, limit, query: searchQuery };
}

export function encodeAreaCursor(areaId: string): string {
  return Buffer.from(areaId, 'utf8').toString('base64url');
}

function readAreaId(value: unknown, fieldErrors: FieldError[]): string | null {
  if (typeof value !== 'string' || !/^area_[a-z0-9-]+$/.test(value)) {
    fieldErrors.push({
      code: 'INVALID_VALUE',
      field: 'areaId',
      message: 'Choose an area from the approved list.',
    });
    return null;
  }

  return value;
}

function readRadiusKm(value: unknown, fieldErrors: FieldError[]): TravelRadiusKm | null {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    !travelRadiusKmOptions.includes(value as TravelRadiusKm)
  ) {
    fieldErrors.push({
      code: 'INVALID_VALUE',
      field: 'radiusKm',
      message: 'Choose a travel radius of 5, 10, 15, 25, or 50 km.',
    });
    return null;
  }

  return value as TravelRadiusKm;
}

function readCoordinate(
  value: unknown,
  field: 'latitude' | 'longitude',
  minimum: number,
  maximum: number,
  fieldErrors: FieldError[],
): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fieldErrors.push({
      code: 'INVALID_TYPE',
      field,
      message: `Provide ${field} as a number.`,
    });
    return null;
  }

  if (value < minimum || value > maximum) {
    fieldErrors.push({
      code: 'OUT_OF_RANGE',
      field,
      message: `Provide ${field} from ${minimum} to ${maximum}.`,
    });
    return null;
  }

  return value;
}

function readSearchQuery(value: unknown, fieldErrors: FieldError[]): string | null {
  if (typeof value !== 'string') {
    fieldErrors.push({
      code: 'REQUIRED',
      field: 'query',
      message: 'Enter at least two characters to search for an area.',
    });
    return null;
  }

  const trimmed = value.trim();

  if (Array.from(trimmed).length < 2 || Array.from(trimmed).length > 100) {
    fieldErrors.push({
      code: 'INVALID_LENGTH',
      field: 'query',
      message: 'Enter between 2 and 100 characters to search for an area.',
    });
    return null;
  }

  return trimmed;
}

function readLimit(value: unknown, fieldErrors: FieldError[]): number | null {
  if (value === undefined) {
    return 20;
  }

  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    fieldErrors.push({
      code: 'INVALID_TYPE',
      field: 'limit',
      message: 'Provide limit as a whole number from 1 to 50.',
    });
    return null;
  }

  const parsed = Number(value);

  if (parsed < 1 || parsed > 50) {
    fieldErrors.push({
      code: 'OUT_OF_RANGE',
      field: 'limit',
      message: 'Provide limit from 1 to 50.',
    });
    return null;
  }

  return parsed;
}

function readCursor(value: unknown, fieldErrors: FieldError[]): string | null {
  if (value === undefined) {
    return null;
  }

  if (typeof value !== 'string' || value.length < 1 || value.length > 200) {
    fieldErrors.push({
      code: 'INVALID_VALUE',
      field: 'cursor',
      message: 'Restart the area search and try again.',
    });
    return null;
  }

  try {
    const decoded = Buffer.from(value, 'base64url').toString('utf8');

    if (!/^area_[a-z0-9-]+$/.test(decoded)) {
      throw new Error('Invalid area cursor');
    }

    return decoded;
  } catch {
    fieldErrors.push({
      code: 'INVALID_VALUE',
      field: 'cursor',
      message: 'Restart the area search and try again.',
    });
    return null;
  }
}

function rejectUnknownFields(
  value: Record<string, unknown>,
  allowedFields: ReadonlySet<string>,
  fieldErrors: FieldError[],
): void {
  for (const field of Object.keys(value)) {
    if (!allowedFields.has(field)) {
      fieldErrors.push({
        code: 'UNRECOGNIZED_FIELD',
        field,
        message: 'Remove this field and submit only the approved location fields.',
      });
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
