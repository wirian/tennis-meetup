import { describe, expect, it, vi } from 'vitest';

import { createEligibilityApi, eligibilityStatusFromAccessError } from './eligibility-api.js';
import { EligibilityAccessError } from './authenticated-api-client.js';

describe('eligibility API contract', () => {
  it('loads the current eligibility state', async () => {
    const request = vi.fn().mockResolvedValue(
      Response.json({
        createdAt: '2026-08-11T00:00:00.000Z',
        eligibilityStatus: 'REQUIRED',
        id: 'usr_0123456789abcdef0123456789abcdef',
      }),
    );
    const api = createEligibilityApi({ request });

    await expect(api.getCurrentAccount()).resolves.toMatchObject({
      eligibilityStatus: 'REQUIRED',
    });
    expect(request).toHaveBeenCalledWith('/me');
  });

  it('submits only the approved self-attestation fields', async () => {
    const request = vi.fn().mockResolvedValue(
      Response.json({
        method: 'SELF_ATTESTATION',
        recordedAt: '2026-08-11T01:00:00.000Z',
        status: 'ELIGIBLE',
      }),
    );
    const api = createEligibilityApi({ request });

    await api.recordSelfAttestation(true, 'eligibility-attempt-001');

    expect(request).toHaveBeenCalledWith('/me/eligibility', {
      body: JSON.stringify({ adultConfirmed: true, method: 'SELF_ATTESTATION' }),
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': 'eligibility-attempt-001',
      },
      method: 'POST',
    });
  });

  it('maps protected-route eligibility errors to gate states', () => {
    expect(
      eligibilityStatusFromAccessError(new EligibilityAccessError('ELIGIBILITY_REQUIRED')),
    ).toBe('REQUIRED');
    expect(eligibilityStatusFromAccessError(new EligibilityAccessError('AGE_RESTRICTED'))).toBe(
      'RESTRICTED',
    );
    expect(eligibilityStatusFromAccessError(new Error('different failure'))).toBeNull();
  });
});
