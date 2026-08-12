export interface AccessTokenProvider {
  clearSession(): Promise<void>;
  getAccessToken(): Promise<string | null>;
}

export interface AuthenticatedApiClient {
  request(path: string, init?: RequestInit): Promise<Response>;
}

export type FetchImplementation = (input: string, init?: RequestInit) => Promise<Response>;

export type EligibilityAccessCode = 'AGE_RESTRICTED' | 'ELIGIBILITY_REQUIRED';

export class EligibilityAccessError extends Error {
  public constructor(public readonly code: EligibilityAccessCode) {
    super(
      code === 'AGE_RESTRICTED'
        ? 'Tennis Meetup MVP is only available to people aged 18 or older.'
        : 'Confirm that you are 18 or older to continue.',
    );
    this.name = 'EligibilityAccessError';
  }
}

export class SessionRequiredError extends Error {
  public readonly code: 'SESSION_EXPIRED' | 'SESSION_REQUIRED';

  public constructor(code: 'SESSION_EXPIRED' | 'SESSION_REQUIRED') {
    super(
      code === 'SESSION_EXPIRED'
        ? 'Your session has expired. Sign in again.'
        : 'Sign in to continue.',
    );
    this.name = 'SessionRequiredError';
    this.code = code;
  }
}

export function createAuthenticatedApiClient(options: {
  baseUrl: string;
  fetch?: FetchImplementation;
  tokenProvider: AccessTokenProvider;
}): AuthenticatedApiClient {
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const fetchImplementation = options.fetch ?? fetch;

  return {
    request: async (path, init = {}) => {
      const accessToken = await options.tokenProvider.getAccessToken();

      if (!accessToken) {
        throw new SessionRequiredError('SESSION_REQUIRED');
      }

      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${accessToken}`);

      const response = await fetchImplementation(resolveApiUrl(baseUrl, path), {
        ...init,
        headers,
      });

      if (response.status === 401) {
        await options.tokenProvider.clearSession().catch(() => undefined);
        throw new SessionRequiredError('SESSION_EXPIRED');
      }

      if (response.status === 403) {
        const code = await readEligibilityAccessCode(response);

        if (code) {
          throw new EligibilityAccessError(code);
        }
      }

      return response;
    },
  };
}

async function readEligibilityAccessCode(
  response: Response,
): Promise<EligibilityAccessCode | null> {
  try {
    const body = (await response.clone().json()) as { code?: unknown };
    return body.code === 'AGE_RESTRICTED' || body.code === 'ELIGIBILITY_REQUIRED'
      ? body.code
      : null;
  } catch {
    return null;
  }
}

function normalizeBaseUrl(value: string): string {
  const url = new URL(value);

  if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
    throw new Error('API base URL must use HTTPS outside local development');
  }

  return `${url.toString().replace(/\/$/, '')}/`;
}

function resolveApiUrl(baseUrl: string, path: string): string {
  return new URL(path.replace(/^\/+/, ''), baseUrl).toString();
}
