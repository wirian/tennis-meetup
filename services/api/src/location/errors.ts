export class LocationNotSupportedError extends Error {
  public constructor() {
    super('The device location is outside the approved pilot areas.');
    this.name = 'LocationNotSupportedError';
  }
}
