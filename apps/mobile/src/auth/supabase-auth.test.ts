import { describe, expect, it, vi } from 'vitest';

import { createSupabaseProvider, loadMobileAuthConfig } from './supabase-auth.js';

describe('mobile Supabase auth boundary', () => {
  it('loads public API, provider, and deep-link configuration', () => {
    expect(
      loadMobileAuthConfig({
        EXPO_PUBLIC_API_BASE_URL: 'https://api.example.test/api/v1',
        EXPO_PUBLIC_AUTH_REDIRECT_URL: 'tennismeetup://auth/confirm',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
        EXPO_PUBLIC_SUPABASE_URL: 'https://project.supabase.co',
      }),
    ).toEqual({
      apiBaseUrl: 'https://api.example.test/api/v1',
      authRedirectUrl: 'tennismeetup://auth/confirm',
      supabasePublishableKey: 'sb_publishable_test',
      supabaseUrl: 'https://project.supabase.co/',
    });
  });

  it('maps an active Supabase session to an access token', async () => {
    const auth = createAuthMock();
    const provider = createSupabaseProvider(auth);

    await expect(provider.getSession()).resolves.toEqual({
      error: false,
      session: { accessToken: 'mobile-access-token' },
    });
  });

  it('clears only the current secure mobile session', async () => {
    const auth = createAuthMock();
    const provider = createSupabaseProvider(auth);

    await provider.signOutLocal();

    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

function createAuthMock() {
  return {
    exchangeCodeForSession: vi.fn().mockResolvedValue({
      data: { session: { access_token: 'mobile-access-token' } },
      error: null,
    }),
    getSession: vi.fn().mockResolvedValue({
      data: { session: { access_token: 'mobile-access-token' } },
      error: null,
    }),
    resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
    signInWithPassword: vi.fn().mockResolvedValue({
      data: { session: { access_token: 'mobile-access-token' } },
      error: null,
    }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    updateUser: vi.fn().mockResolvedValue({ data: {}, error: null }),
  };
}
