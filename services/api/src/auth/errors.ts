export class InvalidAccessTokenError extends Error {
  public constructor() {
    super('Access token is invalid or expired');
    this.name = 'InvalidAccessTokenError';
  }
}

export class AuthenticationUnavailableError extends Error {
  public constructor() {
    super('Authentication dependency is unavailable');
    this.name = 'AuthenticationUnavailableError';
  }
}
