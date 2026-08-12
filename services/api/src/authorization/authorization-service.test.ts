import { describe, expect, it, vi } from 'vitest';

import { createAuthorizationService, type AuthorizationContext } from './authorization-service.js';
import { ForbiddenActionError, ResourceNotVisibleError } from './errors.js';

const actorUserId = 'usr_0123456789abcdef0123456789abcdef';
const otherUserId = 'usr_fedcba9876543210fedcba9876543210';

describe('authorization service', () => {
  it.each([
    ['PROFILE_READ', 'PROFILE'],
    ['PROFILE_UPDATE', 'PROFILE'],
    ['REQUEST_EDIT', 'HIT_REQUEST'],
    ['REQUEST_PAUSE', 'HIT_REQUEST'],
    ['REQUEST_RESUME', 'HIT_REQUEST'],
    ['REQUEST_CANCEL', 'HIT_REQUEST'],
    ['REQUEST_INTERESTS_READ', 'HIT_REQUEST'],
    ['INTEREST_READ', 'INTEREST'],
    ['BLOCK_DELETE', 'BLOCK'],
    ['REPORT_CREATE', 'REPORT'],
  ] as const)('allows an owner to perform %s on %s', async (action, resourceType) => {
    const audit = { recordDenied: vi.fn() };
    const authorization = createAuthorizationService(audit);
    const resource = { id: 'opaque-resource-id' };
    const load = vi.fn().mockResolvedValue({ ownerUserId: actorUserId, resource });

    await expect(
      authorization.authorizeOwnedResource(createContext(action, resourceType), resource.id, load),
    ).resolves.toBe(resource);
    expect(load).toHaveBeenCalledWith(resource.id);
    expect(audit.recordDenied).not.toHaveBeenCalled();
  });

  it.each([
    ['MATCH_READ', 'MATCH'],
    ['MATCH_CONFIRM', 'MATCH'],
    ['HANDOFF_CREATE', 'HANDOFF'],
    ['HIT_READ', 'HIT'],
    ['HIT_CANCEL', 'HIT'],
    ['HIT_COMPLETE', 'HIT'],
  ] as const)('allows a participant to perform %s on %s', async (action, resourceType) => {
    const audit = { recordDenied: vi.fn() };
    const authorization = createAuthorizationService(audit);
    const resource = { id: 'opaque-resource-id' };

    await expect(
      authorization.authorizeParticipantResource(
        createContext(action, resourceType),
        resource.id,
        vi.fn().mockResolvedValue({
          participantUserIds: [otherUserId, actorUserId],
          resource,
        }),
      ),
    ).resolves.toBe(resource);
    expect(audit.recordDenied).not.toHaveBeenCalled();
  });

  it('returns the same privacy-preserving denial for a missing and foreign owned resource', async () => {
    const audit = { recordDenied: vi.fn() };
    const authorization = createAuthorizationService(audit);
    const context = createContext('REQUEST_EDIT', 'HIT_REQUEST');

    await expect(
      authorization.authorizeOwnedResource(context, 'hr_missing', vi.fn().mockResolvedValue(null)),
    ).rejects.toBeInstanceOf(ResourceNotVisibleError);
    await expect(
      authorization.authorizeOwnedResource(
        context,
        'hr_foreign',
        vi.fn().mockResolvedValue({ ownerUserId: otherUserId, resource: {} }),
      ),
    ).rejects.toBeInstanceOf(ResourceNotVisibleError);

    expect(audit.recordDenied).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ reason: 'RESOURCE_MISSING', status: 404 }),
    );
    expect(audit.recordDenied).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ reason: 'NOT_OWNER', status: 404 }),
    );
  });

  it('hides matches, hits, and handoffs from non-participants', async () => {
    const audit = { recordDenied: vi.fn() };
    const authorization = createAuthorizationService(audit);

    await expect(
      authorization.authorizeParticipantResource(
        createContext('HANDOFF_CREATE', 'HANDOFF'),
        'mat_private',
        vi.fn().mockResolvedValue({ participantUserIds: [otherUserId], resource: {} }),
      ),
    ).rejects.toBeInstanceOf(ResourceNotVisibleError);
    expect(audit.recordDenied).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'NOT_PARTICIPANT', status: 404 }),
    );
  });

  it.each([
    ['INTEREST_CREATE', 'HIT_REQUEST'],
    ['BLOCK_CREATE', 'BLOCK'],
  ] as const)('forbids self-targeting for %s', (action, resourceType) => {
    const audit = { recordDenied: vi.fn() };
    const authorization = createAuthorizationService(audit);

    expect(() =>
      authorization.authorizeDifferentUser(createContext(action, resourceType), actorUserId),
    ).toThrow(ForbiddenActionError);
    expect(audit.recordDenied).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'SAME_USER', status: 403 }),
    );
  });

  it('fails closed when denial audit logging fails', async () => {
    const authorization = createAuthorizationService({
      recordDenied: vi.fn(() => {
        throw new Error('audit unavailable');
      }),
    });

    await expect(
      authorization.authorizeOwnedResource(
        createContext('PROFILE_READ', 'PROFILE'),
        actorUserId,
        vi.fn().mockResolvedValue({ ownerUserId: otherUserId, resource: {} }),
      ),
    ).rejects.toBeInstanceOf(ResourceNotVisibleError);
  });
});

function createContext(
  action: AuthorizationContext['action'],
  resourceType: AuthorizationContext['resourceType'],
): AuthorizationContext {
  return {
    action,
    actorUserId,
    correlationId: 'corr_authorization_test',
    resourceType,
  };
}
