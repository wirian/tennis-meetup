export const webShell = {
  name: 'Tennis Meetup web',
  platform: 'web',
} as const;

export {
  createWebAuthBoundary,
  createWebAuthBoundaryFromClient,
  loadWebAuthConfig,
  type WebAuthBoundary,
  type WebAuthConfig,
} from './auth/supabase-auth.js';

export {
  createWebEligibilityFlow,
  webEligibilityScreen,
  type WebEligibilityDestination,
  type WebEligibilitySubmissionResult,
} from './eligibility/eligibility-flow.js';

export {
  createWebProfileFlow,
  webProfileScreens,
  type WebProfileLoadResult,
  type WebProfileSubmissionResult,
} from './profile/profile-flow.js';

export {
  createInitialWebLocationDraft,
  createWebLocationFlow,
  webLocationScreen,
  type WebAreaSearchResult,
  type WebDeviceLocationResult,
  type WebLocationPermissionAdapter,
  type WebLocationPermissionResult,
  type WebLocationSubmissionResult,
} from './location/location-flow.js';
