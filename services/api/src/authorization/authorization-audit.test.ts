import { describe, expect, it, vi } from 'vitest';

import { createAuthorizationAudit } from './authorization-audit.js';

describe('authorization audit', () => {
  it('records a useful denial without resource, owner, or participant identifiers', () => {
    const info = vi.fn();
    const audit = createAuthorizationAudit({
      environment: 'test',
      logger: { error: vi.fn(), info },
    });

    audit.recordDenied({
      action: 'REQUEST_EDIT',
      actorUserId: 'usr_0123456789abcdef0123456789abcdef',
      correlationId: 'corr_authorization_test',
      reason: 'NOT_OWNER',
      resourceType: 'HIT_REQUEST',
      status: 404,
    });

    expect(info).toHaveBeenCalledWith({
      action: 'REQUEST_EDIT',
      actorUserId: 'usr_0123456789abcdef0123456789abcdef',
      correlationId: 'corr_authorization_test',
      environment: 'test',
      event: 'authorization.denied',
      reason: 'NOT_OWNER',
      resourceType: 'HIT_REQUEST',
      status: 404,
    });
    expect(JSON.stringify(info.mock.calls)).not.toMatch(
      /resourceId|ownerUserId|participantUserIds/,
    );
  });
});
