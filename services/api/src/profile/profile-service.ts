import type {
  AuthorizationContext,
  AuthorizationService,
} from '../authorization/authorization-service.js';
import type { ProfileRepository } from './profile-repository.js';
import type { PlayerProfile, PlayerProfileInput } from './types.js';

export interface ProfileService {
  getOwnProfile(context: AuthorizationContext): Promise<PlayerProfile>;
  replaceOwnProfile(
    context: AuthorizationContext,
    input: PlayerProfileInput,
  ): Promise<PlayerProfile>;
}

export function createProfileService(
  repository: ProfileRepository,
  authorization: AuthorizationService,
): ProfileService {
  return {
    getOwnProfile: async (context) =>
      authorization.authorizeOwnedResource(context, context.actorUserId, async (userId) =>
        repository.findByUserId(userId),
      ),
    replaceOwnProfile: async (context, input) => {
      const existing = await repository.findByUserId(context.actorUserId);

      if (existing) {
        await authorization.authorizeOwnedResource(
          context,
          existing.resource.id,
          async (profileId) => (profileId === existing.resource.id ? existing : null),
        );
      }

      return repository.upsertForUser(context.actorUserId, input);
    },
  };
}
