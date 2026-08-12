export interface FieldError {
  code: string;
  field: string;
  message: string;
}

export class RequestValidationError extends Error {
  public constructor(public readonly fieldErrors: FieldError[]) {
    super('The request contains invalid fields.');
    this.name = 'RequestValidationError';
  }
}
