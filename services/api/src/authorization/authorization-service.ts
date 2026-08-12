import { ForbiddenActionError, ResourceNotVisibleError } from './errors.js';

export type AuthorizationAction =
  | 'BLOCK_CREATE'
  | 'BLOCK_DELETE'
  | 'HANDOFF_CREATE'
  | 'HIT_CANCEL'
  | 'HIT_COMPLETE'
  | 'HIT_READ'
  | 'INTEREST_CREATE'
  | 'INTEREST_READ'
  | 'MATCH_CONFIRM'
  | 'MATCH_READ'
  | 'PROFILE_READ'
  | 'PROFILE_UPDATE'
  | 'REPORT_CREATE'
  | 'REQUEST_CANCEL'
  | 'REQUEST_EDIT'
  | 'REQUEST_INTERESTS_READ'
  | 'REQUEST_PAUSE'
  | 'REQUEST_RESUME';

export type AuthorizationResourceType =
  | 'BLOCK'
  | 'HANDOFF'
  | 'HIT'
  | 'HIT_REQUEST'
  | 'INTEREST'
  | 'MATCH'
  | 'PROFILE'
  | 'REPORT';

export type AuthorizationDenialReason =
  | 'NOT_OWNER'
  | 'NOT_PARTICIPANT'
  | 'RESOURCE_MISSING'
  | 'SAME_USER';

export interface AuthorizationDenialAuditEvent {
  action: AuthorizationAction;
  actorUserId: string;
  correlationId: string;
  reason: AuthorizationDenialReason;
  resourceType: AuthorizationResourceType;
  status: 403 | 404;
}

export interface AuthorizationAuditSink {
  recordDenied(event: AuthorizationDenialAuditEvent): void;
}

export interface AuthorizationContext {
  action: AuthorizationAction;
  actorUserId: string;
  correlationId: string;
  resourceType: AuthorizationResourceType;
}

export interface OwnedAuthorizationView<TResource> {
  ownerUserId: string;
  resource: TResource;
}

export interface ParticipantAuthorizationView<TResource> {
  participantUserIds: readonly string[];
  resource: TResource;
}

export interface AuthorizationService {
  authorizeDifferentUser(context: AuthorizationContext, targetUserId: string): void;
  authorizeOwnedResource<TResource>(
    context: AuthorizationContext,
    resourceId: string,
    load: (resourceId: string) => Promise<OwnedAuthorizationView<TResource> | null>,
  ): Promise<TResource>;
  authorizeParticipantResource<TResource>(
    context: AuthorizationContext,
    resourceId: string,
    load: (resourceId: string) => Promise<ParticipantAuthorizationView<TResource> | null>,
  ): Promise<TResource>;
}

export function createAuthorizationService(audit: AuthorizationAuditSink): AuthorizationService {
  return {
    authorizeDifferentUser: (context, targetUserId) => {
      if (context.actorUserId === targetUserId) {
        deny(audit, context, 'SAME_USER', 403);
      }
    },
    authorizeOwnedResource: async (context, resourceId, load) => {
      const view = await load(resourceId);

      if (!view) {
        deny(audit, context, 'RESOURCE_MISSING', 404);
      }

      if (view.ownerUserId !== context.actorUserId) {
        deny(audit, context, 'NOT_OWNER', 404);
      }

      return view.resource;
    },
    authorizeParticipantResource: async (context, resourceId, load) => {
      const view = await load(resourceId);

      if (!view) {
        deny(audit, context, 'RESOURCE_MISSING', 404);
      }

      if (!view.participantUserIds.includes(context.actorUserId)) {
        deny(audit, context, 'NOT_PARTICIPANT', 404);
      }

      return view.resource;
    },
  };
}

function deny(
  audit: AuthorizationAuditSink,
  context: AuthorizationContext,
  reason: AuthorizationDenialReason,
  status: 403 | 404,
): never {
  try {
    audit.recordDenied({
      action: context.action,
      actorUserId: context.actorUserId,
      correlationId: context.correlationId,
      reason,
      resourceType: context.resourceType,
      status,
    });
  } catch {
    // Audit failures must not turn a denied request into an allowed request.
  }

  if (status === 404) {
    throw new ResourceNotVisibleError();
  }

  throw new ForbiddenActionError();
}
