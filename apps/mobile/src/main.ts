export const mobileShell = {
  name: 'Tennis Meetup mobile',
  platforms: ['ios', 'android'],
} as const;

export {
  createMobileAuthBoundary,
  createMobileAuthBoundaryFromClient,
  loadMobileAuthConfig,
  type MobileAuthBoundary,
  type MobileAuthConfig,
  type MobileSecureStorage,
} from './auth/supabase-auth.js';

export {
  createMobileEligibilityFlow,
  mobileEligibilityScreen,
  type MobileEligibilityDestination,
  type MobileEligibilitySubmissionResult,
} from './eligibility/eligibility-flow.js';

export {
  createMobileProfileFlow,
  mobileProfileScreens,
  type MobileProfileLoadResult,
  type MobileProfileSubmissionResult,
} from './profile/profile-flow.js';

export {
  createInitialMobileLocationDraft,
  createMobileLocationFlow,
  mobileLocationScreen,
  type MobileAreaSearchResult,
  type MobileDeviceLocationResult,
  type MobileLocationPermissionAdapter,
  type MobileLocationPermissionStatus,
  type MobileLocationSubmissionResult,
} from './location/location-flow.js';
