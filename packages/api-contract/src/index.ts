export const apiVersion = 'v1' as const;

export const apiBasePath = `/api/${apiVersion}` as const;

export {
  createAuthenticatedApiClient,
  EligibilityAccessError,
  SessionRequiredError,
  type AccessTokenProvider,
  type AuthenticatedApiClient,
  type EligibilityAccessCode,
  type FetchImplementation,
} from './authenticated-api-client.js';

export {
  ApiResponseError,
  createEligibilityApi,
  eligibilityStatusFromAccessError,
  type ApiFieldError,
  type CurrentAccount,
  type EligibilityApi,
  type EligibilityDecision,
  type EligibilityMethod,
  type EligibilityStatus,
} from './eligibility-api.js';

export {
  createLocationApi,
  defaultTravelRadiusKm,
  readLocationPreference,
  travelRadiusOptions,
  validateLocationPreferenceDraft,
  type Area,
  type AreaPage,
  type DeviceCoordinates,
  type LocationApi,
  type LocationDraftField,
  type LocationDraftFieldError,
  type LocationDraftValidationResult,
  type LocationPreference,
  type LocationPreferenceDraft,
  type LocationPreferenceInput,
  type TravelRadiusKm,
} from './location-api.js';

export {
  createProfileApi,
  profileSkillOptions,
  validatePlayerProfileDraft,
  type PlayerProfile,
  type PlayerProfileDraft,
  type PlayerProfileInput,
  type ProfileApi,
  type ProfileDraftField,
  type ProfileDraftFieldError,
  type ProfileDraftValidationResult,
  type ProfileSkillValue,
  type SelfReportedSkill,
} from './profile-api.js';
