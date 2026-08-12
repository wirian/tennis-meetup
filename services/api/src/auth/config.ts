export interface AuthConfig {
  audience: string;
  issuerUrl: string;
  jwksUrl: string;
}

export function loadAuthConfig(
  values: Readonly<Record<string, string | undefined>> = process.env,
): AuthConfig {
  const issuer = parseUrl(requireValue(values, 'AUTH_ISSUER_URL'), 'AUTH_ISSUER_URL');
  const issuerUrl = issuer.toString().replace(/\/$/, '');
  const configuredJwksUrl = values.AUTH_JWKS_URL?.trim();
  const jwksUrl = configuredJwksUrl
    ? parseUrl(configuredJwksUrl, 'AUTH_JWKS_URL').toString()
    : `${issuerUrl}/.well-known/jwks.json`;

  return {
    audience: requireValue(values, 'AUTH_AUDIENCE'),
    issuerUrl,
    jwksUrl,
  };
}

function requireValue(values: Readonly<Record<string, string | undefined>>, key: string): string {
  const value = values[key]?.trim();

  if (!value) {
    throw new Error(`Missing required authentication configuration: ${key}`);
  }

  return value;
}

function parseUrl(value: string, key: string): URL {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${key} must be an absolute URL`);
  }

  if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
    throw new Error(`${key} must use HTTPS outside local development`);
  }

  return url;
}
