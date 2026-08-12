import type { EligibilityRepository } from './eligibility-repository.js';
import type { EligibilityDecision, EligibilityMethod } from './types.js';

export interface EligibilitySubmission {
  adultConfirmed: boolean;
  method: EligibilityMethod;
}

export interface EligibilityService {
  recordDecision(userId: string, submission: EligibilitySubmission): Promise<EligibilityDecision>;
}

export class AgeRestrictedError extends Error {
  public constructor() {
    super('The user is not eligible for Tennis Meetup MVP.');
    this.name = 'AgeRestrictedError';
  }
}

export class EligibilityAlreadyRecordedError extends Error {
  public constructor() {
    super('A different eligibility decision has already been recorded.');
    this.name = 'EligibilityAlreadyRecordedError';
  }
}

export function createEligibilityService(repository: EligibilityRepository): EligibilityService {
  return {
    recordDecision: async (userId, submission) => {
      const requestedStatus = submission.adultConfirmed ? 'ELIGIBLE' : 'RESTRICTED';
      const result = await repository.recordFirstDecision({
        method: submission.method,
        status: requestedStatus,
        userId,
      });

      if (result.decision.status === 'RESTRICTED') {
        throw new AgeRestrictedError();
      }

      if (!result.created && result.decision.status !== requestedStatus) {
        throw new EligibilityAlreadyRecordedError();
      }

      return result.decision;
    },
  };
}
