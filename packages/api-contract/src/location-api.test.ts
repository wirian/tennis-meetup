import { describe, expect, it, vi } from 'vitest';

import { ApiResponseError } from './eligibility-api.js';
import {
  createLocationApi,
  defaultTravelRadiusKm,
  travelRadiusOptions,
  validateLocationPreferenceDraft,
} from './location-api.js';

describe('location API contract', () => {
  it('exposes the approved kilometre radii with a 15 km default', () => {
    expect(travelRadiusOptions.map((option) => option.value)).toEqual([5, 10, 15, 25, 50]);
    expect(defaultTravelRadiusKm).toBe(15);
  });

  it('searches the API-owned area catalogue with encoded input', async () => {
    const request = vi.fn().mockResolvedValue(
      Response.json({
        items: [{ id: 'area_albert-park', label: 'Albert Park' }],
        nextCursor: null,
      }),
    );
    const api = createLocationApi({ request });

    await expect(api.searchAreas('Albert Park', null, 10)).resolves.toEqual({
      items: [{ id: 'area_albert-park', label: 'Albert Park' }],
      nextCursor: null,
    });
    expect(request).toHaveBeenCalledWith('/locations/areas?limit=10&query=Albert+Park');
  });

  it('sends transient coordinates only to the resolver and reads a coarse area', async () => {
    const request = vi.fn().mockResolvedValue(
      Response.json({
        id: 'area_albert-park',
        label: 'Albert Park',
        latitude: -37.845076,
        longitude: 144.960792,
      }),
    );
    const api = createLocationApi({ request });

    await expect(api.resolveArea({ latitude: -37.845076, longitude: 144.960792 })).resolves.toEqual(
      { id: 'area_albert-park', label: 'Albert Park' },
    );
    expect(request).toHaveBeenCalledWith('/locations/resolve', {
      body: JSON.stringify({ latitude: -37.845076, longitude: 144.960792 }),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    });
  });

  it('returns null when coordinates need the manual-area fallback', async () => {
    const api = createLocationApi({
      request: vi
        .fn()
        .mockResolvedValue(Response.json({ code: 'LOCATION_NOT_SUPPORTED' }, { status: 422 })),
    });

    await expect(api.resolveArea({ latitude: -38.1499, longitude: 144.3617 })).resolves.toBeNull();
  });

  it('persists only an approved area ID and radius', async () => {
    const request = vi
      .fn()
      .mockResolvedValue(
        Response.json({ areaId: 'area_hawthorn', areaLabel: 'Hawthorn', radiusKm: 15 }),
      );
    const api = createLocationApi({ request });

    await api.replaceCurrentPreference({ areaId: 'area_hawthorn', radiusKm: 15 });

    expect(request).toHaveBeenCalledWith('/me/profile/location', {
      body: JSON.stringify({ areaId: 'area_hawthorn', radiusKm: 15 }),
      headers: { 'Content-Type': 'application/json' },
      method: 'PUT',
    });
  });

  it('preserves API validation errors for accessible field recovery', async () => {
    const api = createLocationApi({
      request: vi.fn().mockResolvedValue(
        Response.json(
          {
            fieldErrors: [
              { code: 'INVALID_VALUE', field: 'radiusKm', message: 'Choose a radius.' },
            ],
          },
          { status: 400 },
        ),
      ),
    });

    await expect(
      api.replaceCurrentPreference({ areaId: 'area_hawthorn', radiusKm: 15 }),
    ).rejects.toEqual(
      expect.objectContaining({
        fieldErrors: [{ code: 'INVALID_VALUE', field: 'radiusKm', message: 'Choose a radius.' }],
        status: 400,
      }),
    );
  });

  it('rejects malformed successful responses as contract failures', async () => {
    const api = createLocationApi({
      request: vi.fn().mockResolvedValue(Response.json({ areaId: 'area_hawthorn', radiusKm: 20 })),
    });

    await expect(
      api.replaceCurrentPreference({ areaId: 'area_hawthorn', radiusKm: 15 }),
    ).rejects.toBeInstanceOf(ApiResponseError);
  });
});

describe('location draft validation', () => {
  it('accepts an approved area and radius', () => {
    expect(
      validateLocationPreferenceDraft({
        area: { id: 'area_hawthorn', label: 'Hawthorn' },
        radiusKm: 15,
      }),
    ).toEqual({
      input: { areaId: 'area_hawthorn', radiusKm: 15 },
      kind: 'valid',
    });
  });

  it('returns area then radius errors in focus order', () => {
    expect(validateLocationPreferenceDraft({ area: null, radiusKm: null })).toEqual({
      fieldErrors: [
        { field: 'areaId', message: 'Choose a Melbourne pilot area.' },
        {
          field: 'radiusKm',
          message: 'Choose a travel radius of 5, 10, 15, 25, or 50 km.',
        },
      ],
      kind: 'invalid',
    });
  });
});
