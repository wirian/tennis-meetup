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

export type WebLocationPermissionResult =
  | { coordinates: DeviceCoordinates; status: 'GRANTED' }
  | { status: 'DENIED' | 'UNAVAILABLE' };

export interface WebLocationPermissionAdapter {
  requestCoordinates(): Promise<WebLocationPermissionResult>;
}

export type WebDeviceLocationResult =
  | { area: Area; announcement: string; kind: 'resolved' }
  | {
      kind: 'manual-required';
      message: string;
      reason: 'DENIED' | 'FAILED' | 'OUTSIDE_PILOT' | 'UNAVAILABLE';
    };

export type WebAreaSearchResult =
  | { items: Area[]; kind: 'complete'; nextCursor: string | null }
  | { focusField: 'areaSearch'; kind: 'validation-error'; message: string }
  | { kind: 'search-error'; message: string; retryAllowed: true };

export type WebLocationSubmissionResult =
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

export const webLocationScreen = {
  area: {
    describedBy: 'area-help area-error',
    errorId: 'area-error',
    helpId: 'area-help',
    helperText:
      'We use an approximate area for matching. Your exact location is not shown to other players.',
    label: 'Approximate area',
    required: true,
  },
  heading: 'Where do you want to play?',
  manualSearch: {
    empty: 'No pilot areas match that search. Try another Melbourne suburb from the list.',
    errorId: 'area-search-error',
    label: 'Search Melbourne pilot areas',
    minimumCharacters: 2,
    resultsRole: 'listbox',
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
    describedBy: 'radius-help radius-error',
    errorId: 'radius-error',
    groupLabel: 'How far are you willing to travel?',
    helpId: 'radius-help',
    options: travelRadiusOptions,
    required: true,
  },
  states: {
    errorAnnouncementRole: 'alert',
    loading: 'Finding your approximate area…',
    locationResolved: 'Approximate area selected.',
    manualDenied: 'Location access was not allowed. Enter an area manually to continue.',
    manualFailed: 'We could not use your location. Enter an area manually or try again.',
    manualOutsidePilot:
      'That location is outside the current Melbourne pilot areas. Enter an area manually to continue.',
    manualUnavailable:
      'Location is not available in this browser. Enter an area manually to continue.',
    saveError: 'We could not save your location. Your selection is still here. Try again.',
    saving: 'Saving your location…',
    searching: 'Searching areas…',
    success: 'Location preference saved.',
  },
  submitLabel: 'Continue',
} as const;

export function createWebLocationFlow(client: AuthenticatedApiClient) {
  const api = createLocationApi(client);

  return {
    searchAreas: async (
      query: string,
      cursor: string | null = null,
    ): Promise<WebAreaSearchResult> => {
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
    submit: async (draft: LocationPreferenceDraft): Promise<WebLocationSubmissionResult> => {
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
          announcement: webLocationScreen.states.success,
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
          message: webLocationScreen.states.saveError,
          retryAllowed: true,
        };
      }
    },
    useDeviceLocation: async (
      adapter: WebLocationPermissionAdapter,
    ): Promise<WebDeviceLocationResult> => {
      try {
        const permission = await adapter.requestCoordinates();

        if (permission.status !== 'GRANTED') {
          return permission.status === 'DENIED'
            ? manualResult('DENIED', webLocationScreen.states.manualDenied)
            : manualResult('UNAVAILABLE', webLocationScreen.states.manualUnavailable);
        }

        const area = await api.resolveArea(permission.coordinates);

        if (!area) {
          return manualResult('OUTSIDE_PILOT', webLocationScreen.states.manualOutsidePilot);
        }

        return {
          announcement: webLocationScreen.states.locationResolved,
          area,
          kind: 'resolved',
        };
      } catch (error) {
        if (isAccessBoundaryError(error)) {
          throw error;
        }

        return manualResult('FAILED', webLocationScreen.states.manualFailed);
      }
    },
  };
}

export function createInitialWebLocationDraft(
  preference: LocationPreference | null,
): LocationPreferenceDraft {
  return preference
    ? {
        area: { id: preference.areaId, label: preference.areaLabel },
        radiusKm: preference.radiusKm,
      }
    : { area: null, radiusKm: defaultTravelRadiusKm };
}

function manualResult(
  reason: Extract<WebDeviceLocationResult, { kind: 'manual-required' }>['reason'],
  message: string,
): WebDeviceLocationResult {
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
