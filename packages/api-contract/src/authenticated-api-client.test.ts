import { describe, expect, it, vi } from 'vitest';

import {
  createAuthenticatedApiClient,
  EligibilityAccessError,
} from './authenticated-api-client.js';

describe('createAuthenticatedApiClient', () => {
  it('adds the current bearer token to an API request', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const client = createAuthenticatedApiClient({
      baseUrl: 'https://api.example.test/api/v1',
      fetch,
      tokenProvider: {
        clearSession: vi.fn(),
        getAccessToken: vi.fn().mockResolvedValue('access-token-value'),
      },
    });

    const response = await client.request('/me');

    expect(response.status).toBe(204);
    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.example.test/api/v1/me');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer access-token-value');
  });

  it('requires a session before making a request', async () => {
    const fetch = vi.fn();
    const client = createAuthenticatedApiClient({
      baseUrl: 'https://api.example.test/api/v1',
      fetch,
      tokenProvider: {
        clearSession: vi.fn(),
        getAccessToken: vi.fn().mockResolvedValue(null),
      },
    });

    await expect(client.request('/me')).rejects.toMatchObject({
      code: 'SESSION_REQUIRED',
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('clears an expired session and never retries a rejected write', async () => {
    const clearSession = vi.fn().mockResolvedValue(undefined);
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    const client = createAuthenticatedApiClient({
      baseUrl: 'https://api.example.test/api/v1',
      fetch,
      tokenProvider: {
        clearSession,
        getAccessToken: vi.fn().mockResolvedValue('expired-token'),
      },
    });

    await expect(
      client.request('/hit-requests', { method: 'POST', body: '{}' }),
    ).rejects.toMatchObject({ code: 'SESSION_EXPIRED' });
    expect(fetch).toHaveBeenCalledOnce();
    expect(clearSession).toHaveBeenCalledOnce();
  });

  it('rejects insecure non-local API URLs', () => {
    expect(() =>
      createAuthenticatedApiClient({
        baseUrl: 'http://api.example.test/api/v1',
        tokenProvider: {
          clearSession: vi.fn(),
          getAccessToken: vi.fn(),
        },
      }),
    ).toThrow('API base URL must use HTTPS');
  });

  it.each(['ELIGIBILITY_REQUIRED', 'AGE_RESTRICTED'] as const)(
    'surfaces the %s gate from any protected API request',
    async (code) => {
      const client = createAuthenticatedApiClient({
        baseUrl: 'https://api.example.test/api/v1',
        fetch: vi
          .fn()
          .mockResolvedValue(
            Response.json(
              { code, message: 'safe message', status: 403 },
              { status: 403, headers: { 'content-type': 'application/problem+json' } },
            ),
          ),
        tokenProvider: {
          clearSession: vi.fn(),
          getAccessToken: vi.fn().mockResolvedValue('access-token'),
        },
      });

      await expect(client.request('/hit-requests')).rejects.toEqual(
        new EligibilityAccessError(code),
      );
    },
  );

  it('leaves unrelated forbidden responses available to resource authorization handling', async () => {
    const forbidden = Response.json({ code: 'FORBIDDEN', status: 403 }, { status: 403 });
    const client = createAuthenticatedApiClient({
      baseUrl: 'https://api.example.test/api/v1',
      fetch: vi.fn().mockResolvedValue(forbidden),
      tokenProvider: {
        clearSession: vi.fn(),
        getAccessToken: vi.fn().mockResolvedValue('access-token'),
      },
    });

    await expect(client.request('/hit-requests')).resolves.toBe(forbidden);
  });
});
