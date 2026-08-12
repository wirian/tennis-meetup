import { describe, expect, it, vi } from 'vitest';

import { createAuthenticationService } from './authentication-service.js';
import { AuthenticationUnavailableError } from './errors.js';

describe('authentication service', () => {
  it('derives the application user from the verified provider identity', async () => {
    const verifier = {
      verify: vi.fn().mockResolvedValue({ issuer: 'issuer', subject: 'provider-subject' }),
    };
    const users = {
      resolveByExternalIdentity: vi.fn().mockResolvedValue({
        createdAt: new Date('2026-08-11T00:00:00.000Z'),
        eligibilityStatus: 'REQUIRED',
        id: 'usr_0123456789abcdef0123456789abcdef',
      }),
    };
    const service = createAuthenticationService({ users, verifier });

    await service.authenticate('access-token');

    expect(verifier.verify).toHaveBeenCalledWith('access-token');
    expect(users.resolveByExternalIdentity).toHaveBeenCalledWith({
      issuer: 'issuer',
      subject: 'provider-subject',
    });
  });

  it('fails closed when internal User mapping is unavailable', async () => {
    const service = createAuthenticationService({
      users: {
        resolveByExternalIdentity: vi.fn().mockRejectedValue(new Error('database unavailable')),
      },
      verifier: {
        verify: vi.fn().mockResolvedValue({ issuer: 'issuer', subject: 'subject' }),
      },
    });

    await expect(service.authenticate('access-token')).rejects.toBeInstanceOf(
      AuthenticationUnavailableError,
    );
  });
});
