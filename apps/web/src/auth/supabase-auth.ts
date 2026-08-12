import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createAuthenticatedApiClient,
  type AuthenticatedApiClient,
} from '@tennis-meetup/api-contract';
import {
  createEmailPasswordAuthService,
  type EmailPasswordAuthService,
  type EmailPasswordProvider,
} from '@tennis-meetup/auth-client';

export interface WebAuthConfig {
  apiBaseUrl: string;
  authRedirectUrl: string;
  supabasePublishableKey: string;
  supabaseUrl: string;
}

export interface WebAuthBoundary {
  api: AuthenticatedApiClient;
  auth: EmailPasswordAuthService;
}

interface SupabaseAuthLike {
  exchangeCodeForSession(authCode: string): Promise<SupabaseSessionResult>;
  getSession(): Promise<SupabaseSessionResult>;
  resetPasswordForEmail(
    email: string,
    options: { redirectTo: string },
  ): Promise<SupabaseErrorResult>;
  signInWithPassword(input: { email: string; password: string }): Promise<SupabaseSessionResult>;
  signOut(options: { scope: 'local' }): Promise<SupabaseErrorResult>;
  signUp(input: {
    email: string;
    options: { emailRedirectTo: string };
    password: string;
  }): Promise<SupabaseSessionResult>;
  updateUser(input: { password: string }): Promise<SupabaseErrorResult>;
}

interface SupabaseErrorResult {
  error: unknown | null;
}

interface SupabaseSessionResult extends SupabaseErrorResult {
  data: { session: { access_token: string } | null };
}

export function loadWebAuthConfig(
  values: Readonly<Record<string, string | undefined>> = process.env,
): WebAuthConfig {
  return {
    apiBaseUrl: requireUrl(values, 'NEXT_PUBLIC_API_BASE_URL'),
    authRedirectUrl: requireUrl(values, 'NEXT_PUBLIC_AUTH_REDIRECT_URL'),
    supabasePublishableKey: requireValue(values, 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
    supabaseUrl: requireUrl(values, 'NEXT_PUBLIC_SUPABASE_URL'),
  };
}

export function createWebAuthBoundary(config: WebAuthConfig): WebAuthBoundary {
  const client = createBrowserClient(config.supabaseUrl, config.supabasePublishableKey);
  return createWebAuthBoundaryFromClient(config, client);
}

export function createWebAuthBoundaryFromClient(
  config: WebAuthConfig,
  client: Pick<SupabaseClient, 'auth'>,
): WebAuthBoundary {
  const auth = createEmailPasswordAuthService({
    provider: createSupabaseProvider(client.auth),
    redirectUrl: config.authRedirectUrl,
  });

  return {
    api: createAuthenticatedApiClient({
      baseUrl: config.apiBaseUrl,
      tokenProvider: auth,
    }),
    auth,
  };
}

export function createSupabaseProvider(auth: SupabaseAuthLike): EmailPasswordProvider {
  return {
    exchangeCode: async (authCode) =>
      toProviderSession(await auth.exchangeCodeForSession(authCode)),
    getSession: async () => toProviderSession(await auth.getSession()),
    requestPasswordReset: async (email, redirectUrl) => {
      const result = await auth.resetPasswordForEmail(email, { redirectTo: redirectUrl });
      return { error: result.error !== null };
    },
    signIn: async (email, password) =>
      toProviderSession(await auth.signInWithPassword({ email, password })),
    signOutLocal: async () => {
      const result = await auth.signOut({ scope: 'local' });
      return { error: result.error !== null };
    },
    signUp: async (email, password, redirectUrl) =>
      toProviderSession(
        await auth.signUp({
          email,
          options: { emailRedirectTo: redirectUrl },
          password,
        }),
      ),
    updatePassword: async (password) => {
      const result = await auth.updateUser({ password });
      return { error: result.error !== null };
    },
  };
}

function toProviderSession(result: SupabaseSessionResult) {
  return {
    error: result.error !== null,
    session: result.data.session ? { accessToken: result.data.session.access_token } : null,
  };
}

function requireValue(values: Readonly<Record<string, string | undefined>>, key: string): string {
  const value = values[key]?.trim();

  if (!value) {
    throw new Error(`Missing required web authentication configuration: ${key}`);
  }

  return value;
}

function requireUrl(values: Readonly<Record<string, string | undefined>>, key: string): string {
  const value = requireValue(values, key);

  try {
    return new URL(value).toString();
  } catch {
    throw new Error(`${key} must be an absolute URL`);
  }
}
