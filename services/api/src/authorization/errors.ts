export class ForbiddenActionError extends Error {
  public constructor() {
    super('The authenticated user cannot perform this action.');
    this.name = 'ForbiddenActionError';
  }
}

export class ResourceNotVisibleError extends Error {
  public constructor() {
    super('The resource does not exist or is not visible to the authenticated user.');
    this.name = 'ResourceNotVisibleError';
  }
}
