import { describe, expect, it, vi } from 'vitest';

import { EligibilityAccessError } from '@tennis-meetup/api-contract';

import { createMobileEligibilityFlow, mobileEligibilityScreen } from './eligibility-flow.js';

describe('mobile eligibility flow', () => {
  it('uses the same explicit choices on iOS and Android', () => {
    expect(mobileEligibilityScreen.options.map((option) => option.label)).toEqual([
      'I confirm I am 18 or older',
      'I am under 18',
    ]);
  });

  it.each([
    ['REQUIRED', 'Eligibility'],
    ['ELIGIBLE', 'Onboarding'],
    ['RESTRICTED', 'AgeRestricted'],
  ] as const)('routes %s accounts to %s', async (eligibilityStatus, destination) => {
    const flow = createMobileEligibilityFlow({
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

  it('does not submit until the user explicitly chooses an answer', async () => {
    const request = vi.fn();
    const flow = createMobileEligibilityFlow({ request });

    await expect(flow.submit(null, 'eligibility-attempt-001')).resolves.toMatchObject({
      kind: 'validation-error',
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('routes direct matching API gates to the eligibility screen', () => {
    const flow = createMobileEligibilityFlow({ request: vi.fn() });

    expect(flow.destinationForApiError(new EligibilityAccessError('ELIGIBILITY_REQUIRED'))).toBe(
      'Eligibility',
    );
  });

  it('keeps an under-18 response in the restricted state', async () => {
    const flow = createMobileEligibilityFlow({
      request: vi.fn().mockRejectedValue(new EligibilityAccessError('AGE_RESTRICTED')),
    });

    await expect(flow.submit(false, 'eligibility-attempt-002')).resolves.toEqual({
      destination: 'AgeRestricted',
      kind: 'complete',
    });
  });
});
