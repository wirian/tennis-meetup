import { describe, expect, it, vi } from 'vitest';

import {
  AuthClientError,
  createEmailPasswordAuthService,
  type EmailPasswordProvider,
} from './index.js';

describe('email/password auth service', () => {
  it('normalizes email and signs in without exposing provider details', async () => {
    const provider = createProvider();
    const service = createService(provider);

    await service.signIn('  PLAYER@Example.COM ', 'valid-password');

    expect(provider.signIn).toHaveBeenCalledWith('player@example.com', 'valid-password');
  });

  it('distinguishes an email-verification signup from an active session', async () => {
    const provider = createProvider({
      signUp: vi.fn().mockResolvedValue({ error: false, session: null }),
    });
    const service = createService(provider);

    await expect(service.signUp('player@example.com', 'password')).resolves.toBe(
      'VERIFICATION_REQUIRED',
    );
  });

  it('uses a generic sign-in error', async () => {
    const provider = createProvider({
      signIn: vi.fn().mockResolvedValue({ error: true, session: null }),
    });
    const service = createService(provider);

    await expect(service.signIn('player@example.com', 'wrong')).rejects.toEqual(
      new AuthClientError('AUTHENTICATION_FAILED', 'The email or password was not accepted.'),
    );
  });

  it('validates email and password before calling the provider', async () => {
    const provider = createProvider();
    const service = createService(provider);

    await expect(service.signIn('not-an-email', 'password')).rejects.toMatchObject({
      code: 'INVALID_EMAIL',
    });
    await expect(service.signIn('player@example.com', '')).rejects.toMatchObject({
      code: 'INVALID_PASSWORD',
    });
    expect(provider.signIn).not.toHaveBeenCalled();
  });

  it('requests recovery without revealing whether an account exists', async () => {
    const provider = createProvider();
    const service = createService(provider);

    await service.requestPasswordReset('player@example.com');

    expect(provider.requestPasswordReset).toHaveBeenCalledWith(
      'player@example.com',
      'https://app.example.test/auth/confirm',
    );
  });

  it('clears only the local session on sign out', async () => {
    const provider = createProvider();
    const service = createService(provider);

    await service.clearSession();

    expect(provider.signOutLocal).toHaveBeenCalledOnce();
  });

  it('exchanges a verification or recovery callback code for a session', async () => {
    const provider = createProvider();
    const service = createService(provider);

    await service.completeRedirect('https://app.example.test/auth/confirm?code=auth-code');

    expect(provider.exchangeCode).toHaveBeenCalledWith('auth-code');
  });

  it('rejects malformed callback links without calling the provider', async () => {
    const provider = createProvider();
    const service = createService(provider);

    await expect(
      service.completeRedirect('https://app.example.test/auth/confirm'),
    ).rejects.toMatchObject({ code: 'INVALID_REDIRECT' });
    expect(provider.exchangeCode).not.toHaveBeenCalled();
  });
});

function createService(provider: EmailPasswordProvider) {
  return createEmailPasswordAuthService({
    provider,
    redirectUrl: 'https://app.example.test/auth/confirm',
  });
}

function createProvider(overrides: Partial<EmailPasswordProvider> = {}): EmailPasswordProvider {
  return {
    exchangeCode: vi.fn().mockResolvedValue({
      error: false,
      session: { accessToken: 'access-token' },
    }),
    getSession: vi.fn().mockResolvedValue({
      error: false,
      session: { accessToken: 'access-token' },
    }),
    requestPasswordReset: vi.fn().mockResolvedValue({ error: false }),
    signIn: vi.fn().mockResolvedValue({
      error: false,
      session: { accessToken: 'access-token' },
    }),
    signOutLocal: vi.fn().mockResolvedValue({ error: false }),
    signUp: vi.fn().mockResolvedValue({
      error: false,
      session: { accessToken: 'access-token' },
    }),
    updatePassword: vi.fn().mockResolvedValue({ error: false }),
    ...overrides,
  };
}
