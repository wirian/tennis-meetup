import { AuthenticationUnavailableError } from './errors.js';
import type { AccessTokenVerifier } from './jwt-verifier.js';
import type { ApplicationUser, UserRepository } from './user-repository.js';

export interface AuthenticationService {
  authenticate(accessToken: string): Promise<ApplicationUser>;
}

export function createAuthenticationService(options: {
  users: UserRepository;
  verifier: AccessTokenVerifier;
}): AuthenticationService {
  return {
    authenticate: async (accessToken) => {
      const identity = await options.verifier.verify(accessToken);

      try {
        return await options.users.resolveByExternalIdentity(identity);
      } catch {
        throw new AuthenticationUnavailableError();
      }
    },
  };
}
