import {
  createEligibilityApi,
  eligibilityStatusFromAccessError,
  type AuthenticatedApiClient,
  type EligibilityStatus,
} from '@tennis-meetup/api-contract';

export type MobileEligibilityDestination = 'AgeRestricted' | 'Eligibility' | 'Onboarding';

export type MobileEligibilitySubmissionResult =
  | { destination: MobileEligibilityDestination; kind: 'complete' }
  | { fieldError: string; kind: 'validation-error' };

export const mobileEligibilityScreen = {
  description: 'You must be 18 or older to use Tennis Meetup MVP.',
  fieldLabel: 'Are you 18 or older?',
  heading: 'Confirm your age',
  options: [
    { label: 'I confirm I am 18 or older', value: true },
    { label: 'I am under 18', value: false },
  ],
  submitLabel: 'Continue',
} as const;

export function createMobileEligibilityFlow(client: AuthenticatedApiClient) {
  const eligibility = createEligibilityApi(client);

  return {
    destinationForApiError: (error: unknown): MobileEligibilityDestination | null => {
      const status = eligibilityStatusFromAccessError(error);
      return status ? toDestination(status) : null;
    },
    loadDestination: async (): Promise<MobileEligibilityDestination> => {
      const account = await eligibility.getCurrentAccount();
      return toDestination(account.eligibilityStatus);
    },
    submit: async (
      adultConfirmed: boolean | null,
      idempotencyKey: string,
    ): Promise<MobileEligibilitySubmissionResult> => {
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

function toDestination(status: EligibilityStatus): MobileEligibilityDestination {
  if (status === 'ELIGIBLE') {
    return 'Onboarding';
  }

  return status === 'RESTRICTED' ? 'AgeRestricted' : 'Eligibility';
}
