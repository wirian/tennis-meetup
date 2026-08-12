import { createLocalJWKSet, errors, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';

import type { AuthConfig } from './config.js';
import { AuthenticationUnavailableError, InvalidAccessTokenError } from './errors.js';
import { createSupabaseJwtVerifier } from './jwt-verifier.js';

const config: AuthConfig = {
  audience: 'authenticated',
  issuerUrl: 'https://project.supabase.co/auth/v1',
  jwksUrl: 'https://project.supabase.co/auth/v1/.well-known/jwks.json',
};

let privateKey: Awaited<ReturnType<typeof generateKeyPair>>['privateKey'];
let keySet: ReturnType<typeof createLocalJWKSet>;

beforeAll(async () => {
  const pair = await generateKeyPair('ES256');
  privateKey = pair.privateKey;
  const publicJwk = await exportJWK(pair.publicKey);
  keySet = createLocalJWKSet({ keys: [{ ...publicJwk, alg: 'ES256', kid: 'test-key' }] });
});

describe('Supabase JWT verifier', () => {
  it('verifies issuer, audience, expiry, signature, role, and subject', async () => {
    const token = await signToken();
    const verifier = createSupabaseJwtVerifier(config, keySet);

    await expect(verifier.verify(token)).resolves.toEqual({
      issuer: config.issuerUrl,
      subject: 'provider-user-id',
    });
  });

  it.each([
    { audience: 'wrong-audience' },
    { issuer: 'https://other.example.test/auth/v1' },
    { role: 'anon' },
    { isAnonymous: true },
  ])('rejects invalid claims %#', async (claims) => {
    const token = await signToken(claims);
    const verifier = createSupabaseJwtVerifier(config, keySet);

    await expect(verifier.verify(token)).rejects.toBeInstanceOf(InvalidAccessTokenError);
  });

  it('rejects expired tokens', async () => {
    const token = await signToken({ expiresAt: Math.floor(Date.now() / 1000) - 1 });
    const verifier = createSupabaseJwtVerifier(config, keySet);

    await expect(verifier.verify(token)).rejects.toBeInstanceOf(InvalidAccessTokenError);
  });

  it('fails closed with a temporary error when JWKS retrieval is unavailable', async () => {
    const token = await signToken();
    const verifier = createSupabaseJwtVerifier(config, async () => {
      throw new TypeError('network unavailable');
    });

    await expect(verifier.verify(token)).rejects.toBeInstanceOf(AuthenticationUnavailableError);
  });

  it('treats a non-success JWKS response as provider unavailability', async () => {
    const token = await signToken();
    const verifier = createSupabaseJwtVerifier(config, async () => {
      throw new errors.JOSEError('Expected 200 OK from the JSON Web Key Set HTTP response');
    });

    await expect(verifier.verify(token)).rejects.toBeInstanceOf(AuthenticationUnavailableError);
  });
});

async function signToken(
  options: {
    audience?: string;
    expiresAt?: number;
    isAnonymous?: boolean;
    issuer?: string;
    role?: string;
  } = {},
): Promise<string> {
  return new SignJWT({
    is_anonymous: options.isAnonymous ?? false,
    role: options.role ?? 'authenticated',
  })
    .setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
    .setIssuedAt()
    .setIssuer(options.issuer ?? config.issuerUrl)
    .setAudience(options.audience ?? config.audience)
    .setSubject('provider-user-id')
    .setExpirationTime(options.expiresAt ?? '5m')
    .sign(privateKey);
}
