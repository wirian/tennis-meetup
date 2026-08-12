import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose';

import type { AuthConfig } from './config.js';
import { AuthenticationUnavailableError, InvalidAccessTokenError } from './errors.js';

export interface VerifiedAuthIdentity {
  issuer: string;
  subject: string;
}

export interface AccessTokenVerifier {
  verify(accessToken: string): Promise<VerifiedAuthIdentity>;
}

export function createSupabaseJwtVerifier(
  config: AuthConfig,
  keySet: JWTVerifyGetKey = createRemoteJWKSet(new URL(config.jwksUrl), {
    cacheMaxAge: 600_000,
    cooldownDuration: 30_000,
    timeoutDuration: 3_000,
  }),
): AccessTokenVerifier {
  return {
    verify: async (accessToken) => {
      try {
        const { payload } = await jwtVerify(accessToken, keySet, {
          algorithms: ['ES256', 'RS256'],
          audience: config.audience,
          issuer: config.issuerUrl,
        });

        if (!payload.sub || payload.role !== 'authenticated' || payload.is_anonymous === true) {
          throw new InvalidAccessTokenError();
        }

        return {
          issuer: config.issuerUrl,
          subject: payload.sub,
        };
      } catch (error) {
        if (error instanceof InvalidAccessTokenError) {
          throw error;
        }

        if (isProviderFailure(error)) {
          throw new AuthenticationUnavailableError();
        }

        throw new InvalidAccessTokenError();
      }
    },
  };
}

function isProviderFailure(error: unknown): boolean {
  return (
    error instanceof errors.JWKSTimeout ||
    error instanceof errors.JWKSInvalid ||
    (error instanceof errors.JOSEError && error.code === 'ERR_JOSE_GENERIC') ||
    (error instanceof TypeError && !(error instanceof errors.JOSEError))
  );
}
