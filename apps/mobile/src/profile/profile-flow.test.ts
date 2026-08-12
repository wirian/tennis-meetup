import { describe, expect, it, vi } from 'vitest';

import { EligibilityAccessError } from '@tennis-meetup/api-contract';

import { createMobileProfileFlow, mobileProfileScreens } from './profile-flow.js';

describe('mobile profile flow', () => {
  it('defines screen-reader labels, hints, input type, and live-region behavior', () => {
    expect(mobileProfileScreens.basicProfile.displayName).toMatchObject({
      accessibilityHint: expect.any(String),
      accessibilityLabel: 'Display name or alias, required',
    });
    expect(mobileProfileScreens.skillAndUtr.skill).toMatchObject({
      accessibilityLabel: 'Tennis skill level, required',
      accessibilityRole: 'radiogroup',
    });
    expect(mobileProfileScreens.skillAndUtr.utr).toMatchObject({
      accessibilityLabel: 'Self-reported UTR, optional',
      keyboardType: 'decimal-pad',
    });
    expect(mobileProfileScreens.states).toMatchObject({
      errorAccessibilityLiveRegion: 'assertive',
      successAccessibilityLiveRegion: 'polite',
    });
  });

  it('uses the same four skill options on iOS and Android', () => {
    expect(mobileProfileScreens.skillAndUtr.skill.options.map((option) => option.label)).toEqual([
      'Beginner',
      'Developing',
      'Intermediate',
      'Advanced',
    ]);
  });

  it('loads existing values into an editable mobile draft', async () => {
    const flow = createMobileProfileFlow({
      request: vi.fn().mockResolvedValue(Response.json(profile())),
    });

    await expect(flow.load()).resolves.toEqual({
      draft: { displayName: 'Alex', skill: 'INTERMEDIATE', utr: '4.2' },
      kind: 'loaded',
      profileExists: true,
    });
  });

  it('returns all local errors and the field that should receive accessibility focus', async () => {
    const request = vi.fn();
    const flow = createMobileProfileFlow({ request });

    await expect(flow.submit({ displayName: '', skill: null, utr: 'bad' })).resolves.toMatchObject({
      fieldErrors: [
        expect.objectContaining({ field: 'displayName' }),
        expect.objectContaining({ field: 'skill' }),
        expect.objectContaining({ field: 'utr' }),
      ],
      focusField: 'displayName',
      kind: 'validation-error',
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('saves a valid optional-UTR profile and announces success', async () => {
    const request = vi.fn().mockResolvedValue(Response.json(profile({ utr: null })));
    const flow = createMobileProfileFlow({ request });

    await expect(
      flow.submit({ displayName: 'Alex', skill: 'ADVANCED', utr: '' }),
    ).resolves.toMatchObject({ announcement: 'Profile saved.', kind: 'complete' });
  });

  it('preserves the mobile draft during an interrupted save', async () => {
    const draft = { displayName: 'Alex', skill: 'BEGINNER' as const, utr: '1.00' };
    const flow = createMobileProfileFlow({
      request: vi.fn().mockRejectedValue(new Error('connection changed')),
    });

    await expect(flow.submit(draft)).resolves.toEqual({
      draft,
      kind: 'save-error',
      message: mobileProfileScreens.states.saveError,
      retryAllowed: true,
    });
  });

  it('returns eligibility gates to the mobile app boundary', async () => {
    const flow = createMobileProfileFlow({
      request: vi.fn().mockRejectedValue(new EligibilityAccessError('ELIGIBILITY_REQUIRED')),
    });

    await expect(flow.load()).rejects.toBeInstanceOf(EligibilityAccessError);
  });
});

function profile(overrides: Record<string, unknown> = {}) {
  return {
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
    ...overrides,
  };
}
