export type EligibilityMethod = 'SELF_ATTESTATION';
export type EligibilityStatus = 'ELIGIBLE' | 'REQUIRED' | 'RESTRICTED';
export type RecordedEligibilityStatus = Exclude<EligibilityStatus, 'REQUIRED'>;

export interface EligibilityDecision {
  method: EligibilityMethod;
  recordedAt: Date;
  status: RecordedEligibilityStatus;
}
