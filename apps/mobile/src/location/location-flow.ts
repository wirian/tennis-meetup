import {
  ApiResponseError,
  createLocationApi,
  defaultTravelRadiusKm,
  EligibilityAccessError,
  SessionRequiredError,
  travelRadiusOptions,
  validateLocationPreferenceDraft,
  type Area,
  type AuthenticatedApiClient,
  type DeviceCoordinates,
  type LocationDraftField,
  type LocationDraftFieldError,
  type LocationPreference,
  type LocationPreferenceDraft,
} from '@tennis-meetup/api-contract';

export type MobileLocationPermissionStatus = 'DENIED' | 'GRANTED' | 'RESTRICTED' | 'UNAVAILABLE';

export interface MobileLocationPermissionAdapter {
  getCoordinates(): Promise<DeviceCoordinates>;
  requestPermission(): Promise<MobileLocationPermissionStatus>;
}

export type MobileDeviceLocationResult =
  | { area: Area; announcement: string; kind: 'resolved' }
  | {
      kind: 'manual-required';
      message: string;
      reason: 'DENIED' | 'FAILED' | 'OUTSIDE_PILOT' | 'RESTRICTED' | 'UNAVAILABLE';
    };

export type MobileAreaSearchResult =
  | { items: Area[]; kind: 'complete'; nextCursor: string | null }
  | { focusField: 'areaSearch'; kind: 'validation-error'; message: string }
  | { kind: 'search-error'; message: string; retryAllowed: true };

export type MobileLocationSubmissionResult =
  | { announcement: string; kind: 'complete'; preference: LocationPreference }
  | {
      draft: LocationPreferenceDraft;
      fieldErrors: LocationDraftFieldError[];
      focusField: LocationDraftField;
      kind: 'validation-error';
    }
  | {
      draft: LocationPreferenceDraft;
      kind: 'save-error';
      message: string;
      retryAllowed: true;
    };

export const mobileLocationScreen = {
  area: {
    accessibilityHint:
      'We use an approximate area for matching. Your exact location is not shown to other players.',
    accessibilityLabel: 'Approximate area, required',
    required: true,
  },
  heading: 'Where do you want to play?',
  manualSearch: {
    accessibilityLabel: 'Search Melbourne pilot areas',
    empty: 'No pilot areas match that search. Try another Melbourne suburb from the list.',
    minimumCharacters: 2,
  },
  permission: {
    action: 'Use my location',
    explainer:
      'Allow location once to find an approximate Melbourne area. Tennis Meetup does not save your device coordinates.',
    manualAction: 'Enter an area manually',
    promptOnlyAfterAction: true,
  },
  progressLabel: 'Profile step 3: Location and travel radius',
  radius: {
    accessibilityHint: 'Choose the farthest distance you are willing to travel to play tennis.',
    accessibilityLabel: 'Travel radius, required',
    options: travelRadiusOptions,
    required: true,
  },
  states: {
    errorAnnouncement: 'assertive',
    loading: 'Finding your approximate area…',
    locationResolved: 'Approximate area selected.',
    manualDenied: 'Location access was not allowed. Enter an area manually to continue.',
    manualFailed: 'We could not use your location. Enter an area manually or try again.',
    manualOutsidePilot:
      'That location is outside the current Melbourne pilot areas. Enter an area manually to continue.',
    manualRestricted:
      'Location access is restricted on this device. Enter an area manually to continue.',
    manualUnavailable:
      'Location is unavailable on this device. Enter an area manually to continue.',
    saveError: 'We could not save your location. Your selection is still here. Try again.',
    saving: 'Saving your location…',
    searching: 'Searching areas…',
    success: 'Location preference saved.',
  },
  submitLabel: 'Continue',
  touchTargetMinimum: 44,
} as const;

export function createMobileLocationFlow(client: AuthenticatedApiClient) {
  const api = createLocationApi(client);

  return {
    searchAreas: async (
      query: string,
      cursor: string | null = null,
    ): Promise<MobileAreaSearchResult> => {
      const trimmed = query.trim();

      if (Array.from(trimmed).length < 2) {
        return {
          focusField: 'areaSearch',
          kind: 'validation-error',
          message: 'Enter at least two characters to search for an area.',
        };
      }

      try {
        const page = await api.searchAreas(trimmed, cursor);
        return { items: page.items, kind: 'complete', nextCursor: page.nextCursor };
      } catch (error) {
        if (isAccessBoundaryError(error)) {
          throw error;
        }

        return {
          kind: 'search-error',
          message: 'We could not search areas. Check your connection and try again.',
          retryAllowed: true,
        };
      }
    },
    submit: async (draft: LocationPreferenceDraft): Promise<MobileLocationSubmissionResult> => {
      const validation = validateLocationPreferenceDraft(draft);

      if (validation.kind === 'invalid') {
        return {
          draft,
          fieldErrors: validation.fieldErrors,
          focusField: validation.fieldErrors[0]?.field ?? 'areaId',
          kind: 'validation-error',
        };
      }

      try {
        const preference = await api.replaceCurrentPreference(validation.input);
        return {
          announcement: mobileLocationScreen.states.success,
          kind: 'complete',
          preference,
        };
      } catch (error) {
        if (isAccessBoundaryError(error)) {
          throw error;
        }

        if (error instanceof ApiResponseError && error.fieldErrors.length > 0) {
          const fieldErrors = mapApiFieldErrors(error.fieldErrors);

          if (fieldErrors.length > 0) {
            return {
              draft,
              fieldErrors,
              focusField: fieldErrors[0]?.field ?? 'areaId',
              kind: 'validation-error',
            };
          }
        }

        return {
          draft,
          kind: 'save-error',
          message: mobileLocationScreen.states.saveError,
          retryAllowed: true,
        };
      }
    },
    useDeviceLocation: async (
      adapter: MobileLocationPermissionAdapter,
    ): Promise<MobileDeviceLocationResult> => {
      try {
        const permission = await adapter.requestPermission();

        if (permission !== 'GRANTED') {
          return permissionFallback(permission);
        }

        const coordinates = await adapter.getCoordinates();
        const area = await api.resolveArea(coordinates);

        if (!area) {
          return manualResult('OUTSIDE_PILOT', mobileLocationScreen.states.manualOutsidePilot);
        }

        return {
          announcement: mobileLocationScreen.states.locationResolved,
          area,
          kind: 'resolved',
        };
      } catch (error) {
        if (isAccessBoundaryError(error)) {
          throw error;
        }

        return manualResult('FAILED', mobileLocationScreen.states.manualFailed);
      }
    },
  };
}

export function createInitialMobileLocationDraft(
  preference: LocationPreference | null,
): LocationPreferenceDraft {
  return preference
    ? {
        area: { id: preference.areaId, label: preference.areaLabel },
        radiusKm: preference.radiusKm,
      }
    : { area: null, radiusKm: defaultTravelRadiusKm };
}

function permissionFallback(
  status: Exclude<MobileLocationPermissionStatus, 'GRANTED'>,
): MobileDeviceLocationResult {
  const messages = {
    DENIED: mobileLocationScreen.states.manualDenied,
    RESTRICTED: mobileLocationScreen.states.manualRestricted,
    UNAVAILABLE: mobileLocationScreen.states.manualUnavailable,
  } as const;

  return manualResult(status, messages[status]);
}

function manualResult(
  reason: Extract<MobileDeviceLocationResult, { kind: 'manual-required' }>['reason'],
  message: string,
): MobileDeviceLocationResult {
  return { kind: 'manual-required', message, reason };
}

function mapApiFieldErrors(
  fieldErrors: readonly { field: string; message: string }[],
): LocationDraftFieldError[] {
  return fieldErrors.flatMap((error): LocationDraftFieldError[] => {
    if (error.field === 'areaId' || error.field === 'radiusKm') {
      return [{ field: error.field, message: error.message }];
    }

    return [];
  });
}

function isAccessBoundaryError(error: unknown): boolean {
  return error instanceof EligibilityAccessError || error instanceof SessionRequiredError;
}
