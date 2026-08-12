import { describe, expect, it, vi } from 'vitest';

import {
  AgeRestrictedError,
  createEligibilityService,
  EligibilityAlreadyRecordedError,
} from './eligibility-service.js';

describe('eligibility service', () => {
  it('records an eligible self-attestation', async () => {
    const repository = {
      recordFirstDecision: vi.fn().mockResolvedValue({
        created: true,
        decision: {
          method: 'SELF_ATTESTATION',
          recordedAt: new Date('2026-08-11T01:00:00.000Z'),
          status: 'ELIGIBLE',
        },
      }),
    };
    const service = createEligibilityService(repository);

    await expect(
      service.recordDecision('usr_0123456789abcdef0123456789abcdef', {
        adultConfirmed: true,
        method: 'SELF_ATTESTATION',
      }),
    ).resolves.toMatchObject({ status: 'ELIGIBLE' });
    expect(repository.recordFirstDecision).toHaveBeenCalledWith({
      method: 'SELF_ATTESTATION',
      status: 'ELIGIBLE',
      userId: 'usr_0123456789abcdef0123456789abcdef',
    });
  });

  it('persists the restricted decision before blocking an under-18 user', async () => {
    const repository = {
      recordFirstDecision: vi.fn().mockResolvedValue({
        created: true,
        decision: {
          method: 'SELF_ATTESTATION',
          recordedAt: new Date('2026-08-11T01:00:00.000Z'),
          status: 'RESTRICTED',
        },
      }),
    };
    const service = createEligibilityService(repository);

    await expect(
      service.recordDecision('usr_0123456789abcdef0123456789abcdef', {
        adultConfirmed: false,
        method: 'SELF_ATTESTATION',
      }),
    ).rejects.toBeInstanceOf(AgeRestrictedError);
    expect(repository.recordFirstDecision).toHaveBeenCalledOnce();
  });

  it('does not allow a restricted decision to be self-reversed', async () => {
    const repository = {
      recordFirstDecision: vi.fn().mockResolvedValue({
        created: false,
        decision: {
          method: 'SELF_ATTESTATION',
          recordedAt: new Date('2026-08-11T01:00:00.000Z'),
          status: 'RESTRICTED',
        },
      }),
    };
    const service = createEligibilityService(repository);

    await expect(
      service.recordDecision('usr_0123456789abcdef0123456789abcdef', {
        adultConfirmed: true,
        method: 'SELF_ATTESTATION',
      }),
    ).rejects.toBeInstanceOf(AgeRestrictedError);
  });

  it('returns the original eligible decision for a repeated confirmation', async () => {
    const decision = {
      method: 'SELF_ATTESTATION' as const,
      recordedAt: new Date('2026-08-11T01:00:00.000Z'),
      status: 'ELIGIBLE' as const,
    };
    const service = createEligibilityService({
      recordFirstDecision: vi.fn().mockResolvedValue({ created: false, decision }),
    });

    await expect(
      service.recordDecision('usr_0123456789abcdef0123456789abcdef', {
        adultConfirmed: true,
        method: 'SELF_ATTESTATION',
      }),
    ).resolves.toBe(decision);
  });

  it('rejects a conflicting decision after eligibility was recorded', async () => {
    const service = createEligibilityService({
      recordFirstDecision: vi.fn().mockResolvedValue({
        created: false,
        decision: {
          method: 'SELF_ATTESTATION',
          recordedAt: new Date('2026-08-11T01:00:00.000Z'),
          status: 'ELIGIBLE',
        },
      }),
    });

    await expect(
      service.recordDecision('usr_0123456789abcdef0123456789abcdef', {
        adultConfirmed: false,
        method: 'SELF_ATTESTATION',
      }),
    ).rejects.toBeInstanceOf(EligibilityAlreadyRecordedError);
  });
});
