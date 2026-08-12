import { describe, expect, it } from 'vitest';

import { loadAuthConfig } from './config.js';

describe('loadAuthConfig', () => {
  it('derives the Supabase JWKS endpoint from the issuer', () => {
    expect(
      loadAuthConfig({
        AUTH_AUDIENCE: 'authenticated',
        AUTH_ISSUER_URL: 'https://project.supabase.co/auth/v1/',
      }),
    ).toEqual({
      audience: 'authenticated',
      issuerUrl: 'https://project.supabase.co/auth/v1',
      jwksUrl: 'https://project.supabase.co/auth/v1/.well-known/jwks.json',
    });
  });

  it('supports an explicit JWKS endpoint for controlled environments', () => {
    expect(
      loadAuthConfig({
        AUTH_AUDIENCE: 'authenticated',
        AUTH_ISSUER_URL: 'http://localhost:54321/auth/v1',
        AUTH_JWKS_URL: 'http://localhost:54321/auth/v1/.well-known/jwks.json',
      }).jwksUrl,
    ).toBe('http://localhost:54321/auth/v1/.well-known/jwks.json');
  });

  it('requires issuer and audience and rejects insecure remote URLs', () => {
    expect(() => loadAuthConfig({ AUTH_AUDIENCE: 'authenticated' })).toThrow(
      'Missing required authentication configuration: AUTH_ISSUER_URL',
    );
    expect(() =>
      loadAuthConfig({
        AUTH_AUDIENCE: 'authenticated',
        AUTH_ISSUER_URL: 'http://project.supabase.co/auth/v1',
      }),
    ).toThrow('AUTH_ISSUER_URL must use HTTPS');
  });
});
