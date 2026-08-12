import { describe, expect, it } from 'vitest';

import { RequestValidationError } from '../validation/request-validation.js';
import {
  encodeAreaCursor,
  readAreaSearchInput,
  readLocationPreferenceInput,
  readLocationResolutionInput,
} from './location-input.js';

describe('location input', () => {
  it.each([5, 10, 15, 25, 50])('accepts the approved %s km travel radius', (radiusKm) => {
    expect(readLocationPreferenceInput({ areaId: 'area_hawthorn', radiusKm })).toEqual({
      areaId: 'area_hawthorn',
      radiusKm,
    });
  });

  it.each([0, 4.5, 20, 51, '15'])('rejects unsupported travel radius %j', (radiusKm) => {
    expectValidationError(
      () => readLocationPreferenceInput({ areaId: 'area_hawthorn', radiusKm }),
      'radiusKm',
    );
  });

  it('rejects unknown or malformed area identifiers and extra sensitive fields', () => {
    expectValidationError(
      () =>
        readLocationPreferenceInput({
          areaId: 'Hawthorn',
          exactAddress: 'private address',
          radiusKm: 15,
        }),
      'areaId',
    );
  });

  it.each([
    [-90, -180],
    [0, 0],
    [90, 180],
    [-37.845076, 144.960792],
  ])('accepts finite coordinates at valid boundaries', (latitude, longitude) => {
    expect(readLocationResolutionInput({ latitude, longitude })).toEqual({
      latitude,
      longitude,
    });
  });

  it.each([
    [{ latitude: -90.1, longitude: 144 }, 'latitude'],
    [{ latitude: -37, longitude: 180.1 }, 'longitude'],
    [{ latitude: '-37', longitude: 144 }, 'latitude'],
    [{ latitude: -37, longitude: Number.NaN }, 'longitude'],
  ])('rejects invalid coordinates without including their values in errors', (input, field) => {
    try {
      readLocationResolutionInput(input);
      throw new Error('Expected validation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(RequestValidationError);
      expect((error as RequestValidationError).fieldErrors).toEqual(
        expect.arrayContaining([expect.objectContaining({ field })]),
      );
      expect(JSON.stringify((error as RequestValidationError).fieldErrors)).not.toContain(
        String(input[field as keyof typeof input]),
      );
    }
  });

  it('normalizes area search and applies the default page size', () => {
    expect(readAreaSearchInput({ query: '  park  ' })).toEqual({
      afterId: null,
      limit: 20,
      query: 'park',
    });
  });

  it('decodes a valid opaque cursor and validates the requested page size', () => {
    expect(
      readAreaSearchInput({ cursor: encodeAreaCursor('area_carlton'), limit: '5', query: 'ar' }),
    ).toEqual({ afterId: 'area_carlton', limit: 5, query: 'ar' });
  });

  it.each([
    [{ query: 'a' }, 'query'],
    [{ limit: '0', query: 'park' }, 'limit'],
    [{ cursor: 'not-a-cursor', query: 'park' }, 'cursor'],
  ])('rejects an invalid area search field', (input, field) => {
    expectValidationError(() => readAreaSearchInput(input), field);
  });
});

function expectValidationError(action: () => unknown, field: string): void {
  try {
    action();
    throw new Error('Expected validation to fail');
  } catch (error) {
    expect(error).toBeInstanceOf(RequestValidationError);
    expect((error as RequestValidationError).fieldErrors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  }
}
