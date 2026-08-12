import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  createAuthenticatedApiClient,
  type AuthenticatedApiClient,
} from '@tennis-meetup/api-contract';
import {
  createEmailPasswordAuthService,
  type EmailPasswordAuthService,
  type EmailPasswordProvider,
} from '@tennis-meetup/auth-client';

export interface MobileSecureStorage {
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
  setItem(key: string, value: string): Promise<void>;
}

export interface MobileAuthConfig {
  apiBaseUrl: string;
  authRedirectUrl: string;
  supabasePublishableKey: string;
  supabaseUrl: string;
}

export interface MobileAuthBoundary {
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

export function loadMobileAuthConfig(
  values: Readonly<Record<string, string | undefined>> = process.env,
): MobileAuthConfig {
  return {
    apiBaseUrl: requireUrl(values, 'EXPO_PUBLIC_API_BASE_URL'),
    authRedirectUrl: requireUrl(values, 'EXPO_PUBLIC_AUTH_REDIRECT_URL'),
    supabasePublishableKey: requireValue(values, 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'),
    supabaseUrl: requireUrl(values, 'EXPO_PUBLIC_SUPABASE_URL'),
  };
}

export function createMobileAuthBoundary(
  config: MobileAuthConfig,
  secureStorage: MobileSecureStorage,
): MobileAuthBoundary {
  const client = createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: false,
      persistSession: true,
      storage: secureStorage,
    },
  });

  return createMobileAuthBoundaryFromClient(config, client);
}

export function createMobileAuthBoundaryFromClient(
  config: MobileAuthConfig,
  client: Pick<SupabaseClient, 'auth'>,
): MobileAuthBoundary {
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
    throw new Error(`Missing required mobile authentication configuration: ${key}`);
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
