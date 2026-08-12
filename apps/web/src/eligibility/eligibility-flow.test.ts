import { describe, expect, it, vi } from 'vitest';

import { EligibilityAccessError } from '@tennis-meetup/api-contract';

import { createWebEligibilityFlow, webEligibilityScreen } from './eligibility-flow.js';

describe('web eligibility flow', () => {
  it('uses explicit, understandable choices without asking for birth data', () => {
    expect(webEligibilityScreen.options.map((option) => option.label)).toEqual([
      'I confirm I am 18 or older',
      'I am under 18',
    ]);
    expect(JSON.stringify(webEligibilityScreen)).not.toMatch(/birth|document|identity/i);
  });

  it.each([
    ['REQUIRED', '/eligibility'],
    ['ELIGIBLE', '/onboarding'],
    ['RESTRICTED', '/eligibility/restricted'],
  ] as const)('routes %s accounts to %s', async (eligibilityStatus, destination) => {
    const flow = createWebEligibilityFlow({
      request: vi.fn().mockResolvedValue(
        Response.json({
          createdAt: '2026-08-11T00:00:00.000Z',
          eligibilityStatus,
          id: 'usr_0123456789abcdef0123456789abcdef',
        }),
      ),
    });

    await expect(flow.loadDestination()).resolves.toBe(destination);
  });

  it('keeps focusable form validation local until an explicit option is chosen', async () => {
    const request = vi.fn();
    const flow = createWebEligibilityFlow({ request });

    await expect(flow.submit(null, 'eligibility-attempt-001')).resolves.toEqual({
      fieldError: 'Choose whether you confirm that you are 18 or older.',
      kind: 'validation-error',
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('routes a protected-action gate back to eligibility', () => {
    const flow = createWebEligibilityFlow({ request: vi.fn() });

    expect(flow.destinationForApiError(new EligibilityAccessError('ELIGIBILITY_REQUIRED'))).toBe(
      '/eligibility',
    );
    expect(flow.destinationForApiError(new Error('network'))).toBeNull();
  });

  it('routes an under-18 response to the non-bypassable restricted state', async () => {
    const flow = createWebEligibilityFlow({
      request: vi.fn().mockRejectedValue(new EligibilityAccessError('AGE_RESTRICTED')),
    });

    await expect(flow.submit(false, 'eligibility-attempt-002')).resolves.toEqual({
      destination: '/eligibility/restricted',
      kind: 'complete',
    });
  });
});
