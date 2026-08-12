export interface ProviderSession {
  accessToken: string;
}

export interface ProviderAuthResult {
  error: boolean;
  session: ProviderSession | null;
}

export interface EmailPasswordProvider {
  exchangeCode(authCode: string): Promise<ProviderAuthResult>;
  getSession(): Promise<ProviderAuthResult>;
  requestPasswordReset(email: string, redirectUrl: string): Promise<{ error: boolean }>;
  signIn(email: string, password: string): Promise<ProviderAuthResult>;
  signOutLocal(): Promise<{ error: boolean }>;
  signUp(email: string, password: string, redirectUrl: string): Promise<ProviderAuthResult>;
  updatePassword(password: string): Promise<{ error: boolean }>;
}

export interface EmailPasswordAuthService {
  clearSession(): Promise<void>;
  completeRedirect(callbackUrl: string): Promise<void>;
  getAccessToken(): Promise<string | null>;
  requestPasswordReset(email: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<'AUTHENTICATED' | 'VERIFICATION_REQUIRED'>;
  updatePassword(password: string): Promise<void>;
}

export type AuthClientErrorCode =
  | 'AUTHENTICATION_FAILED'
  | 'INVALID_EMAIL'
  | 'INVALID_PASSWORD'
  | 'INVALID_REDIRECT'
  | 'PROVIDER_UNAVAILABLE';

export class AuthClientError extends Error {
  public constructor(
    public readonly code: AuthClientErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AuthClientError';
  }
}

export function createEmailPasswordAuthService(options: {
  provider: EmailPasswordProvider;
  redirectUrl: string;
}): EmailPasswordAuthService {
  const redirectUrl = validateRedirectUrl(options.redirectUrl);

  return {
    clearSession: async () => {
      const result = await options.provider.signOutLocal();

      if (result.error) {
        throw providerUnavailable();
      }
    },
    completeRedirect: async (callbackUrl) => {
      const authCode = readAuthCode(callbackUrl);
      const result = await options.provider.exchangeCode(authCode);

      if (result.error || !result.session) {
        throw new AuthClientError(
          'AUTHENTICATION_FAILED',
          'The verification or recovery link is invalid or has expired.',
        );
      }
    },
    getAccessToken: async () => {
      const result = await options.provider.getSession();

      if (result.error) {
        throw providerUnavailable();
      }

      return result.session?.accessToken ?? null;
    },
    requestPasswordReset: async (email) => {
      const normalizedEmail = normalizeEmail(email);
      const result = await options.provider.requestPasswordReset(normalizedEmail, redirectUrl);

      if (result.error) {
        throw providerUnavailable();
      }
    },
    signIn: async (email, password) => {
      const normalizedEmail = normalizeEmail(email);
      validatePassword(password);
      const result = await options.provider.signIn(normalizedEmail, password);

      if (result.error || !result.session) {
        throw new AuthClientError(
          'AUTHENTICATION_FAILED',
          'The email or password was not accepted.',
        );
      }
    },
    signUp: async (email, password) => {
      const normalizedEmail = normalizeEmail(email);
      validatePassword(password);
      const result = await options.provider.signUp(normalizedEmail, password, redirectUrl);

      if (result.error) {
        throw new AuthClientError('AUTHENTICATION_FAILED', 'The account could not be created.');
      }

      return result.session ? 'AUTHENTICATED' : 'VERIFICATION_REQUIRED';
    },
    updatePassword: async (password) => {
      validatePassword(password);
      const result = await options.provider.updatePassword(password);

      if (result.error) {
        throw new AuthClientError('AUTHENTICATION_FAILED', 'The password could not be updated.');
      }
    },
  };
}

function normalizeEmail(value: string): string {
  const email = value.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AuthClientError('INVALID_EMAIL', 'Enter a valid email address.');
  }

  return email;
}

function validatePassword(value: string): void {
  if (!value) {
    throw new AuthClientError('INVALID_PASSWORD', 'Enter your password.');
  }
}

function validateRedirectUrl(value: string): string {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error('Authentication redirect URL must be an absolute URL');
  }

  if (
    url.protocol !== 'https:' &&
    url.protocol !== 'tennismeetup:' &&
    url.hostname !== 'localhost' &&
    url.hostname !== '127.0.0.1'
  ) {
    throw new Error('Authentication redirect URL must use HTTPS outside local development');
  }

  return url.toString();
}

function readAuthCode(callbackUrl: string): string {
  let url: URL;

  try {
    url = new URL(callbackUrl);
  } catch {
    throw new AuthClientError('INVALID_REDIRECT', 'The account link is invalid.');
  }

  const code = url.searchParams.get('code');

  if (!code) {
    throw new AuthClientError('INVALID_REDIRECT', 'The account link is invalid.');
  }

  return code;
}

function providerUnavailable(): AuthClientError {
  return new AuthClientError(
    'PROVIDER_UNAVAILABLE',
    'Account access is temporarily unavailable. Please try again.',
  );
}
