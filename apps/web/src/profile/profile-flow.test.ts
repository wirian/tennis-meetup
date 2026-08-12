import { describe, expect, it, vi } from 'vitest';

import { SessionRequiredError } from '@tennis-meetup/api-contract';

import { createWebProfileFlow, webProfileScreens } from './profile-flow.js';

describe('web profile flow', () => {
  it('defines keyboard- and screen-reader-associated labels, help, and errors', () => {
    expect(webProfileScreens.basicProfile.displayName).toMatchObject({
      describedBy: expect.stringContaining('display-name-error'),
      label: 'Display name or alias',
      required: true,
    });
    expect(webProfileScreens.skillAndUtr.skill).toMatchObject({
      describedBy: expect.stringContaining('skill-error'),
      groupLabel: expect.any(String),
      required: true,
    });
    expect(webProfileScreens.skillAndUtr.utr).toMatchObject({
      describedBy: expect.stringContaining('utr-error'),
      label: 'Self-reported UTR (optional)',
    });
    expect(webProfileScreens.states.errorAnnouncementRole).toBe('alert');
  });

  it('loads an empty draft before the first profile save', async () => {
    const flow = createWebProfileFlow({
      request: vi.fn().mockResolvedValue(new Response(null, { status: 404 })),
    });

    await expect(flow.load()).resolves.toEqual({
      draft: { displayName: '', skill: null, utr: '' },
      kind: 'loaded',
      profileExists: false,
    });
  });

  it('loads existing values for editing without unrelated profile fields', async () => {
    const flow = createWebProfileFlow({
      request: vi.fn().mockResolvedValue(Response.json(profile())),
    });

    await expect(flow.load()).resolves.toEqual({
      draft: { displayName: 'Alex', skill: 'INTERMEDIATE', utr: '4.2' },
      kind: 'loaded',
      profileExists: true,
    });
  });

  it('focuses the first invalid field without making a request', async () => {
    const request = vi.fn();
    const flow = createWebProfileFlow({ request });
    const draft = { displayName: '', skill: null, utr: '16.51' } as const;

    await expect(flow.submit(draft)).resolves.toMatchObject({
      draft,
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

  it('saves the normalized profile and returns an accessible confirmation', async () => {
    const request = vi
      .fn()
      .mockResolvedValue(Response.json(profile({ displayName: 'Casey', utr: null })));
    const flow = createWebProfileFlow({ request });

    await expect(
      flow.submit({ displayName: '  Casey  ', skill: 'DEVELOPING', utr: '' }),
    ).resolves.toMatchObject({ announcement: 'Profile saved.', kind: 'complete' });
    expect(request).toHaveBeenCalledWith(
      '/me/profile',
      expect.objectContaining({
        body: JSON.stringify({
          displayName: 'Casey',
          skill: { scale: 'SELF_REPORTED_V1', value: 'DEVELOPING' },
          utr: null,
        }),
      }),
    );
  });

  it('preserves the draft and maps API validation to its field', async () => {
    const draft = { displayName: 'Alex', skill: 'INTERMEDIATE' as const, utr: '16.5' };
    const flow = createWebProfileFlow({
      request: vi.fn().mockResolvedValue(
        Response.json(
          {
            fieldErrors: [
              { code: 'INVALID_VALUE', field: 'skill.value', message: 'Choose a skill.' },
            ],
          },
          { status: 400 },
        ),
      ),
    });

    await expect(flow.submit(draft)).resolves.toEqual({
      draft,
      fieldErrors: [{ field: 'skill', message: 'Choose a skill.' }],
      focusField: 'skill',
      kind: 'validation-error',
    });
  });

  it('preserves entered values and offers retry after a network failure', async () => {
    const draft = { displayName: 'Alex', skill: 'INTERMEDIATE' as const, utr: '4.2' };
    const flow = createWebProfileFlow({
      request: vi.fn().mockRejectedValue(new Error('offline')),
    });

    await expect(flow.submit(draft)).resolves.toEqual({
      draft,
      kind: 'save-error',
      message: webProfileScreens.states.saveError,
      retryAllowed: true,
    });
  });

  it('returns session expiry to the global authentication boundary', async () => {
    const flow = createWebProfileFlow({
      request: vi.fn().mockRejectedValue(new SessionRequiredError('SESSION_EXPIRED')),
    });

    await expect(flow.load()).rejects.toBeInstanceOf(SessionRequiredError);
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
