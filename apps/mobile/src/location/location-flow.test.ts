import { describe, expect, it, vi } from 'vitest';

import { SessionRequiredError } from '@tennis-meetup/api-contract';

import {
  createInitialMobileLocationDraft,
  createMobileLocationFlow,
  mobileLocationScreen,
} from './location-flow.js';

describe('mobile location flow', () => {
  it('defines pre-permission explanation, manual fallback, and accessible controls', () => {
    expect(mobileLocationScreen.permission).toMatchObject({
      manualAction: 'Enter an area manually',
      promptOnlyAfterAction: true,
    });
    expect(mobileLocationScreen.area.accessibilityLabel).toContain('required');
    expect(mobileLocationScreen.radius.accessibilityLabel).toContain('required');
    expect(mobileLocationScreen.states.errorAnnouncement).toBe('assertive');
    expect(mobileLocationScreen.touchTargetMinimum).toBeGreaterThanOrEqual(44);
  });

  it('starts with the approved 15 km default and restores a saved preference', () => {
    expect(createInitialMobileLocationDraft(null)).toEqual({ area: null, radiusKm: 15 });
    expect(
      createInitialMobileLocationDraft({
        areaId: 'area_kew',
        areaLabel: 'Kew',
        radiusKm: 10,
      }),
    ).toEqual({ area: { id: 'area_kew', label: 'Kew' }, radiusKm: 10 });
  });

  it('requests permission then resolves granted coordinates to a coarse area', async () => {
    const request = vi
      .fn()
      .mockResolvedValue(Response.json({ id: 'area_albert-park', label: 'Albert Park' }));
    const requestPermission = vi.fn().mockResolvedValue('GRANTED');
    const getCoordinates = vi
      .fn()
      .mockResolvedValue({ latitude: -37.845076, longitude: 144.960792 });
    const flow = createMobileLocationFlow({ request });

    await expect(
      flow.useDeviceLocation({ getCoordinates, requestPermission }),
    ).resolves.toMatchObject({
      area: { id: 'area_albert-park', label: 'Albert Park' },
      kind: 'resolved',
    });
    expect(requestPermission).toHaveBeenCalledOnce();
    expect(getCoordinates).toHaveBeenCalledOnce();
  });

  it.each(['DENIED', 'RESTRICTED', 'UNAVAILABLE'] as const)(
    'moves %s permission to manual entry without reading coordinates',
    async (status) => {
      const getCoordinates = vi.fn();
      const request = vi.fn();
      const flow = createMobileLocationFlow({ request });

      await expect(
        flow.useDeviceLocation({
          getCoordinates,
          requestPermission: vi.fn().mockResolvedValue(status),
        }),
      ).resolves.toMatchObject({ kind: 'manual-required', reason: status });
      expect(getCoordinates).not.toHaveBeenCalled();
      expect(request).not.toHaveBeenCalled();
    },
  );

  it('uses manual fallback when coordinates are unavailable after permission', async () => {
    const flow = createMobileLocationFlow({ request: vi.fn() });

    await expect(
      flow.useDeviceLocation({
        getCoordinates: vi.fn().mockRejectedValue(new Error('location service unavailable')),
        requestPermission: vi.fn().mockResolvedValue('GRANTED'),
      }),
    ).resolves.toMatchObject({ kind: 'manual-required', reason: 'FAILED' });
  });

  it('uses manual fallback when the resolved location is outside the pilot', async () => {
    const flow = createMobileLocationFlow({
      request: vi
        .fn()
        .mockResolvedValue(Response.json({ code: 'LOCATION_NOT_SUPPORTED' }, { status: 422 })),
    });

    await expect(
      flow.useDeviceLocation({
        getCoordinates: vi.fn().mockResolvedValue({ latitude: -38.1499, longitude: 144.3617 }),
        requestPermission: vi.fn().mockResolvedValue('GRANTED'),
      }),
    ).resolves.toMatchObject({ kind: 'manual-required', reason: 'OUTSIDE_PILOT' });
  });

  it('supports manual area search and an empty state', async () => {
    const request = vi.fn().mockResolvedValue(Response.json({ items: [], nextCursor: null }));
    const flow = createMobileLocationFlow({ request });

    await expect(flow.searchAreas('kew')).resolves.toEqual({
      items: [],
      kind: 'complete',
      nextCursor: null,
    });
    expect(request).toHaveBeenCalledWith('/locations/areas?limit=20&query=kew');
  });

  it('validates, preserves, and announces location submissions', async () => {
    const request = vi
      .fn()
      .mockResolvedValue(Response.json({ areaId: 'area_kew', areaLabel: 'Kew', radiusKm: 10 }));
    const flow = createMobileLocationFlow({ request });

    await expect(flow.submit({ area: null, radiusKm: null })).resolves.toMatchObject({
      focusField: 'areaId',
      kind: 'validation-error',
    });

    const draft = { area: { id: 'area_kew', label: 'Kew' }, radiusKm: 10 as const };
    await expect(flow.submit(draft)).resolves.toMatchObject({
      announcement: 'Location preference saved.',
      kind: 'complete',
    });
  });

  it('preserves a selected draft when saving fails', async () => {
    const flow = createMobileLocationFlow({
      request: vi.fn().mockRejectedValue(new Error('offline')),
    });
    const draft = { area: { id: 'area_kew', label: 'Kew' }, radiusKm: 10 as const };

    await expect(flow.submit(draft)).resolves.toEqual({
      draft,
      kind: 'save-error',
      message: mobileLocationScreen.states.saveError,
      retryAllowed: true,
    });
  });

  it('returns session expiry to the global authentication boundary', async () => {
    const flow = createMobileLocationFlow({
      request: vi.fn().mockRejectedValue(new SessionRequiredError('SESSION_EXPIRED')),
    });

    await expect(flow.searchAreas('kew')).rejects.toBeInstanceOf(SessionRequiredError);
  });
});
