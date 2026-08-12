import {
  createEligibilityApi,
  eligibilityStatusFromAccessError,
  type AuthenticatedApiClient,
  type EligibilityStatus,
} from '@tennis-meetup/api-contract';

export type WebEligibilityDestination = '/eligibility' | '/eligibility/restricted' | '/onboarding';

export type WebEligibilitySubmissionResult =
  | { destination: WebEligibilityDestination; kind: 'complete' }
  | { fieldError: string; kind: 'validation-error' };

export const webEligibilityScreen = {
  description: 'You must be 18 or older to use Tennis Meetup MVP.',
  fieldLabel: 'Are you 18 or older?',
  heading: 'Confirm your age',
  options: [
    { label: 'I confirm I am 18 or older', value: true },
    { label: 'I am under 18', value: false },
  ],
  submitLabel: 'Continue',
} as const;

export function createWebEligibilityFlow(client: AuthenticatedApiClient) {
  const eligibility = createEligibilityApi(client);

  return {
    destinationForApiError: (error: unknown): WebEligibilityDestination | null => {
      const status = eligibilityStatusFromAccessError(error);
      return status ? toDestination(status) : null;
    },
    loadDestination: async (): Promise<WebEligibilityDestination> => {
      const account = await eligibility.getCurrentAccount();
      return toDestination(account.eligibilityStatus);
    },
    submit: async (
      adultConfirmed: boolean | null,
      idempotencyKey: string,
    ): Promise<WebEligibilitySubmissionResult> => {
      if (adultConfirmed === null) {
        return {
          fieldError: 'Choose whether you confirm that you are 18 or older.',
          kind: 'validation-error',
        };
      }

      try {
        const decision = await eligibility.recordSelfAttestation(adultConfirmed, idempotencyKey);
        return { destination: toDestination(decision.status), kind: 'complete' };
      } catch (error) {
        const status = eligibilityStatusFromAccessError(error);

        if (status) {
          return { destination: toDestination(status), kind: 'complete' };
        }

        throw error;
      }
    },
  };
}

function toDestination(status: EligibilityStatus): WebEligibilityDestination {
  if (status === 'ELIGIBLE') {
    return '/onboarding';
  }

  return status === 'RESTRICTED' ? '/eligibility/restricted' : '/eligibility';
}
