import { describe, expect, it, vi } from 'vitest';

import { SessionRequiredError } from '@tennis-meetup/api-contract';

import {
  createInitialWebLocationDraft,
  createWebLocationFlow,
  webLocationScreen,
} from './location-flow.js';

describe('web location flow', () => {
  it('defines explicit permission, manual fallback, and accessible form semantics', () => {
    expect(webLocationScreen.permission).toMatchObject({
      manualAction: 'Enter an area manually',
      promptOnlyAfterAction: true,
    });
    expect(webLocationScreen.area.describedBy).toContain('area-error');
    expect(webLocationScreen.radius).toMatchObject({
      groupLabel: expect.any(String),
      required: true,
    });
    expect(webLocationScreen.states.errorAnnouncementRole).toBe('alert');
  });

  it('starts with the approved 15 km default without guessing an area', () => {
    expect(createInitialWebLocationDraft(null)).toEqual({ area: null, radiusKm: 15 });
  });

  it('requests coordinates only after the use-location action and resolves a coarse area', async () => {
    const request = vi
      .fn()
      .mockResolvedValue(Response.json({ id: 'area_albert-park', label: 'Albert Park' }));
    const requestCoordinates = vi.fn().mockResolvedValue({
      coordinates: { latitude: -37.845076, longitude: 144.960792 },
      status: 'GRANTED',
    });
    const flow = createWebLocationFlow({ request });

    await expect(flow.useDeviceLocation({ requestCoordinates })).resolves.toEqual({
      announcement: 'Approximate area selected.',
      area: { id: 'area_albert-park', label: 'Albert Park' },
      kind: 'resolved',
    });
    expect(requestCoordinates).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledWith(
      '/locations/resolve',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it.each([
    ['DENIED', 'DENIED'],
    ['UNAVAILABLE', 'UNAVAILABLE'],
  ] as const)(
    'moves %s permission to manual entry without calling the resolver',
    async (status, reason) => {
      const request = vi.fn();
      const flow = createWebLocationFlow({ request });

      await expect(
        flow.useDeviceLocation({ requestCoordinates: vi.fn().mockResolvedValue({ status }) }),
      ).resolves.toMatchObject({ kind: 'manual-required', reason });
      expect(request).not.toHaveBeenCalled();
    },
  );

  it('moves an unsupported resolved location to manual entry', async () => {
    const flow = createWebLocationFlow({
      request: vi
        .fn()
        .mockResolvedValue(Response.json({ code: 'LOCATION_NOT_SUPPORTED' }, { status: 422 })),
    });

    await expect(
      flow.useDeviceLocation({
        requestCoordinates: vi.fn().mockResolvedValue({
          coordinates: { latitude: -38.1499, longitude: 144.3617 },
          status: 'GRANTED',
        }),
      }),
    ).resolves.toMatchObject({ kind: 'manual-required', reason: 'OUTSIDE_PILOT' });
  });

  it('validates manual search before requesting and exposes an empty result', async () => {
    const request = vi.fn().mockResolvedValue(Response.json({ items: [], nextCursor: null }));
    const flow = createWebLocationFlow({ request });

    await expect(flow.searchAreas('a')).resolves.toMatchObject({
      focusField: 'areaSearch',
      kind: 'validation-error',
    });
    expect(request).not.toHaveBeenCalled();

    await expect(flow.searchAreas('park')).resolves.toEqual({
      items: [],
      kind: 'complete',
      nextCursor: null,
    });
  });

  it('focuses area then radius errors without saving', async () => {
    const request = vi.fn();
    const flow = createWebLocationFlow({ request });
    const draft = { area: null, radiusKm: null };

    await expect(flow.submit(draft)).resolves.toMatchObject({
      draft,
      fieldErrors: [
        expect.objectContaining({ field: 'areaId' }),
        expect.objectContaining({ field: 'radiusKm' }),
      ],
      focusField: 'areaId',
      kind: 'validation-error',
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('preserves the draft on save failure and confirms successful retry', async () => {
    const draft = {
      area: { id: 'area_hawthorn', label: 'Hawthorn' },
      radiusKm: 15 as const,
    };
    const request = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(
        Response.json({ areaId: 'area_hawthorn', areaLabel: 'Hawthorn', radiusKm: 15 }),
      );
    const flow = createWebLocationFlow({ request });

    await expect(flow.submit(draft)).resolves.toEqual({
      draft,
      kind: 'save-error',
      message: webLocationScreen.states.saveError,
      retryAllowed: true,
    });
    await expect(flow.submit(draft)).resolves.toMatchObject({
      announcement: 'Location preference saved.',
      kind: 'complete',
    });
  });

  it('returns session expiry to the global authentication boundary', async () => {
    const flow = createWebLocationFlow({
      request: vi.fn().mockRejectedValue(new SessionRequiredError('SESSION_EXPIRED')),
    });

    await expect(flow.searchAreas('park')).rejects.toBeInstanceOf(SessionRequiredError);
  });
});
