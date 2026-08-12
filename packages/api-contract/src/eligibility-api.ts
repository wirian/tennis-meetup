import { type AuthenticatedApiClient, EligibilityAccessError } from './authenticated-api-client.js';

export type EligibilityMethod = 'SELF_ATTESTATION';
export type EligibilityStatus = 'ELIGIBLE' | 'REQUIRED' | 'RESTRICTED';

export interface CurrentAccount {
  createdAt: string;
  eligibilityStatus: EligibilityStatus;
  id: string;
}

export interface EligibilityDecision {
  method: EligibilityMethod;
  recordedAt: string;
  status: Exclude<EligibilityStatus, 'REQUIRED'>;
}

export interface EligibilityApi {
  getCurrentAccount(): Promise<CurrentAccount>;
  recordSelfAttestation(
    adultConfirmed: boolean,
    idempotencyKey: string,
  ): Promise<EligibilityDecision>;
}

export interface ApiFieldError {
  code: string;
  field: string;
  message: string;
}

export class ApiResponseError extends Error {
  public constructor(
    public readonly status: number,
    public readonly fieldErrors: readonly ApiFieldError[] = [],
  ) {
    super('The API request could not be completed.');
    this.name = 'ApiResponseError';
  }
}

export function createEligibilityApi(client: AuthenticatedApiClient): EligibilityApi {
  return {
    getCurrentAccount: async () => {
      const response = await client.request('/me');

      if (!response.ok) {
        throw new ApiResponseError(response.status);
      }

      return readCurrentAccount(await readJson(response));
    },
    recordSelfAttestation: async (adultConfirmed, idempotencyKey) => {
      const response = await client.request('/me/eligibility', {
        body: JSON.stringify({ adultConfirmed, method: 'SELF_ATTESTATION' }),
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        method: 'POST',
      });

      if (!response.ok) {
        throw new ApiResponseError(response.status);
      }

      return readEligibilityDecision(await readJson(response));
    },
  };
}

export function eligibilityStatusFromAccessError(error: unknown): EligibilityStatus | null {
  if (!(error instanceof EligibilityAccessError)) {
    return null;
  }

  return error.code === 'AGE_RESTRICTED' ? 'RESTRICTED' : 'REQUIRED';
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new ApiResponseError(response.status);
  }
}

function readCurrentAccount(value: unknown): CurrentAccount {
  if (!isRecord(value) || !isEligibilityStatus(value.eligibilityStatus)) {
    throw new ApiResponseError(502);
  }

  if (typeof value.createdAt !== 'string' || typeof value.id !== 'string') {
    throw new ApiResponseError(502);
  }

  return {
    createdAt: value.createdAt,
    eligibilityStatus: value.eligibilityStatus,
    id: value.id,
  };
}

function readEligibilityDecision(value: unknown): EligibilityDecision {
  if (
    !isRecord(value) ||
    value.method !== 'SELF_ATTESTATION' ||
    (value.status !== 'ELIGIBLE' && value.status !== 'RESTRICTED') ||
    typeof value.recordedAt !== 'string'
  ) {
    throw new ApiResponseError(502);
  }

  return {
    method: value.method,
    recordedAt: value.recordedAt,
    status: value.status,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isEligibilityStatus(value: unknown): value is EligibilityStatus {
  return value === 'ELIGIBLE' || value === 'REQUIRED' || value === 'RESTRICTED';
}
