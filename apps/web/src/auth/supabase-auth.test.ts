import { describe, expect, it, vi } from 'vitest';

import { createSupabaseProvider, loadWebAuthConfig } from './supabase-auth.js';

describe('web Supabase auth boundary', () => {
  it('loads only public client configuration', () => {
    expect(
      loadWebAuthConfig({
        NEXT_PUBLIC_API_BASE_URL: 'https://api.example.test/api/v1',
        NEXT_PUBLIC_AUTH_REDIRECT_URL: 'https://app.example.test/auth/confirm',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
        NEXT_PUBLIC_SUPABASE_URL: 'https://project.supabase.co',
      }),
    ).toEqual({
      apiBaseUrl: 'https://api.example.test/api/v1',
      authRedirectUrl: 'https://app.example.test/auth/confirm',
      supabasePublishableKey: 'sb_publishable_test',
      supabaseUrl: 'https://project.supabase.co/',
    });
  });

  it('uses email/password signup with the configured verification redirect', async () => {
    const auth = createAuthMock();
    const provider = createSupabaseProvider(auth);

    await provider.signUp('player@example.com', 'password', 'https://app.example.test/confirm');

    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'player@example.com',
      options: { emailRedirectTo: 'https://app.example.test/confirm' },
      password: 'password',
    });
  });

  it('clears only the current browser session', async () => {
    const auth = createAuthMock();
    const provider = createSupabaseProvider(auth);

    await provider.signOutLocal();

    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

function createAuthMock() {
  return {
    exchangeCodeForSession: vi.fn().mockResolvedValue({
      data: { session: { access_token: 'token' } },
      error: null,
    }),
    getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
    signInWithPassword: vi.fn().mockResolvedValue({
      data: { session: { access_token: 'token' } },
      error: null,
    }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    updateUser: vi.fn().mockResolvedValue({ data: {}, error: null }),
  };
}
