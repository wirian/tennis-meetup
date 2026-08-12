import { describe, expect, it, vi } from 'vitest';

import { ApiResponseError } from './eligibility-api.js';
import {
  createProfileApi,
  profileSkillOptions,
  validatePlayerProfileDraft,
} from './profile-api.js';

describe('profile API contract', () => {
  it('exposes the four approved plain-language skill choices', () => {
    expect(profileSkillOptions.map(({ label, value }) => ({ label, value }))).toEqual([
      { label: 'Beginner', value: 'BEGINNER' },
      { label: 'Developing', value: 'DEVELOPING' },
      { label: 'Intermediate', value: 'INTERMEDIATE' },
      { label: 'Advanced', value: 'ADVANCED' },
    ]);
  });

  it('treats a missing current profile as an empty onboarding state', async () => {
    const api = createProfileApi({
      request: vi.fn().mockResolvedValue(new Response(null, { status: 404 })),
    });

    await expect(api.getCurrentProfile()).resolves.toBeNull();
  });

  it('submits only the approved core profile fields', async () => {
    const request = vi.fn().mockResolvedValue(Response.json(profileResponse()));
    const api = createProfileApi({ request });
    const input = {
      displayName: 'Alex',
      skill: { scale: 'SELF_REPORTED_V1' as const, value: 'INTERMEDIATE' as const },
      utr: 4.2,
    };

    await api.replaceCurrentProfile(input);

    expect(request).toHaveBeenCalledWith('/me/profile', {
      body: JSON.stringify(input),
      headers: { 'Content-Type': 'application/json' },
      method: 'PUT',
    });
  });

  it('reads only the approved response projection', async () => {
    const api = createProfileApi({
      request: vi.fn().mockResolvedValue(
        Response.json({
          ...profileResponse(),
          authSubject: 'provider-private-id',
          contactNumber: '+64 21 555 0101',
          exactLocation: '-36.848461,174.763336',
          userId: 'usr_private',
        }),
      ),
    });

    const profile = await api.getCurrentProfile();

    expect(profile).toEqual(profileResponse());
    expect(JSON.stringify(profile)).not.toMatch(/authSubject|contactNumber|exactLocation|userId/);
  });

  it('reads an approximate location without retaining coordinate or source fields', async () => {
    const api = createProfileApi({
      request: vi.fn().mockResolvedValue(
        Response.json({
          ...profileResponse(),
          areaLabel: 'Hawthorn',
          location: {
            areaId: 'area_hawthorn',
            areaLabel: 'Hawthorn',
            latitude: -37.824791,
            longitude: 145.032081,
            radiusKm: 15,
            sourceAreaId: '101436',
          },
        }),
      ),
    });

    const profile = await api.getCurrentProfile();

    expect(profile?.location).toEqual({
      areaId: 'area_hawthorn',
      areaLabel: 'Hawthorn',
      radiusKm: 15,
    });
    expect(JSON.stringify(profile)).not.toMatch(/latitude|longitude|sourceAreaId/);
  });

  it('preserves API field errors for accessible form recovery', async () => {
    const api = createProfileApi({
      request: vi.fn().mockResolvedValue(
        Response.json(
          {
            code: 'VALIDATION_FAILED',
            fieldErrors: [{ code: 'OUT_OF_RANGE', field: 'utr', message: 'Enter a valid UTR.' }],
          },
          { status: 400 },
        ),
      ),
    });

    try {
      await api.replaceCurrentProfile({
        displayName: 'Alex',
        skill: { scale: 'SELF_REPORTED_V1', value: 'INTERMEDIATE' },
        utr: 16.51,
      });
      throw new Error('Expected API request to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiResponseError);
      expect((error as ApiResponseError).fieldErrors).toEqual([
        { code: 'OUT_OF_RANGE', field: 'utr', message: 'Enter a valid UTR.' },
      ]);
    }
  });

  it('rejects a malformed successful response as a dependency contract failure', async () => {
    const api = createProfileApi({
      request: vi.fn().mockResolvedValue(Response.json({ displayName: 'Alex' })),
    });

    await expect(api.getCurrentProfile()).rejects.toMatchObject({ status: 502 });
  });
});

describe('profile draft validation', () => {
  it.each(['', '1', '1.00', '4.2', '16.50'])('accepts optional or valid UTR text %j', (utr) => {
    expect(
      validatePlayerProfileDraft({ displayName: '  Alex  ', skill: 'DEVELOPING', utr }),
    ).toEqual({
      input: {
        displayName: 'Alex',
        skill: { scale: 'SELF_REPORTED_V1', value: 'DEVELOPING' },
        utr: utr === '' ? null : Number(utr),
      },
      kind: 'valid',
    });
  });

  it.each(['0.99', '16.51', '4.201', 'not-a-number'])(
    'returns a field error for invalid UTR text %s',
    (utr) => {
      expect(
        validatePlayerProfileDraft({ displayName: 'Alex', skill: 'INTERMEDIATE', utr }),
      ).toMatchObject({
        fieldErrors: expect.arrayContaining([expect.objectContaining({ field: 'utr' })]),
        kind: 'invalid',
      });
    },
  );

  it('returns display-name and skill errors together in focus order', () => {
    expect(validatePlayerProfileDraft({ displayName: ' ', skill: null, utr: '' })).toEqual({
      fieldErrors: [
        { field: 'displayName', message: 'Enter a display name between 1 and 80 characters.' },
        { field: 'skill', message: 'Choose the level that best describes your current tennis.' },
      ],
      kind: 'invalid',
    });
  });
});

function profileResponse() {
  return {
    areaLabel: null,
    availabilityWindows: [],
    displayName: 'Alex',
    id: 'prf_0123456789abcdef0123456789abcdef',
    location: null,
    preferredCourtIds: [],
    preferredCourts: [],
    skill: { scale: 'SELF_REPORTED_V1' as const, value: 'INTERMEDIATE' as const },
    updatedAt: '2026-08-12T01:00:00.000Z',
    utr: 4.2,
  };
}
