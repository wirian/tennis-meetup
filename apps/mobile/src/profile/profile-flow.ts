import {
  ApiResponseError,
  createProfileApi,
  EligibilityAccessError,
  profileSkillOptions,
  SessionRequiredError,
  validatePlayerProfileDraft,
  type AuthenticatedApiClient,
  type PlayerProfile,
  type PlayerProfileDraft,
  type ProfileDraftField,
  type ProfileDraftFieldError,
} from '@tennis-meetup/api-contract';

export type MobileProfileLoadResult =
  | { draft: PlayerProfileDraft; kind: 'loaded'; profileExists: boolean }
  | { kind: 'load-error'; message: string; retryAllowed: true };

export type MobileProfileSubmissionResult =
  | { announcement: string; kind: 'complete'; profile: PlayerProfile }
  | {
      draft: PlayerProfileDraft;
      fieldErrors: ProfileDraftFieldError[];
      focusField: ProfileDraftField;
      kind: 'validation-error';
    }
  | { draft: PlayerProfileDraft; kind: 'save-error'; message: string; retryAllowed: true };

export const mobileProfileScreens = {
  basicProfile: {
    displayName: {
      accessibilityHint: 'This is the name other players will see.',
      accessibilityLabel: 'Display name or alias, required',
      maxLength: 80,
      required: true,
    },
    heading: 'About you',
    progressLabel: 'Profile step 1 of 2',
  },
  skillAndUtr: {
    heading: 'Your tennis level',
    progressLabel: 'Profile step 2 of 2',
    skill: {
      accessibilityHint: 'Choose the level that best describes your current tennis.',
      accessibilityLabel: 'Tennis skill level, required',
      accessibilityRole: 'radiogroup',
      options: profileSkillOptions,
      required: true,
    },
    utr: {
      accessibilityHint:
        'Optional. If entered, other players will see this value labelled Self-reported.',
      accessibilityLabel: 'Self-reported UTR, optional',
      keyboardType: 'decimal-pad',
      required: false,
    },
    unknownUtrAction: 'I don’t know my UTR',
  },
  states: {
    errorAccessibilityLiveRegion: 'assertive',
    loadError: 'We could not load your profile. Try again.',
    loading: 'Loading your profile…',
    saveError: 'We could not save your profile. Your entries are still here. Try again.',
    saving: 'Saving your profile…',
    success: 'Profile saved.',
    successAccessibilityLiveRegion: 'polite',
  },
  submitLabel: 'Save profile',
} as const;

export function createMobileProfileFlow(client: AuthenticatedApiClient) {
  const api = createProfileApi(client);

  return {
    load: async (): Promise<MobileProfileLoadResult> => {
      try {
        const profile = await api.getCurrentProfile();
        return {
          draft: profile ? toDraft(profile) : emptyDraft(),
          kind: 'loaded',
          profileExists: profile !== null,
        };
      } catch (error) {
        if (isAccessBoundaryError(error)) {
          throw error;
        }

        return {
          kind: 'load-error',
          message: mobileProfileScreens.states.loadError,
          retryAllowed: true,
        };
      }
    },
    submit: async (draft: PlayerProfileDraft): Promise<MobileProfileSubmissionResult> => {
      const validation = validatePlayerProfileDraft(draft);

      if (validation.kind === 'invalid') {
        return {
          draft,
          fieldErrors: validation.fieldErrors,
          focusField: validation.fieldErrors[0]?.field ?? 'displayName',
          kind: 'validation-error',
        };
      }

      try {
        const profile = await api.replaceCurrentProfile(validation.input);
        return {
          announcement: mobileProfileScreens.states.success,
          kind: 'complete',
          profile,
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
              focusField: fieldErrors[0]?.field ?? 'displayName',
              kind: 'validation-error',
            };
          }
        }

        return {
          draft,
          kind: 'save-error',
          message: mobileProfileScreens.states.saveError,
          retryAllowed: true,
        };
      }
    },
  };
}

function emptyDraft(): PlayerProfileDraft {
  return { displayName: '', skill: null, utr: '' };
}

function toDraft(profile: PlayerProfile): PlayerProfileDraft {
  return {
    displayName: profile.displayName,
    skill: profile.skill.value,
    utr: profile.utr === null ? '' : String(profile.utr),
  };
}

function isAccessBoundaryError(error: unknown): boolean {
  return error instanceof EligibilityAccessError || error instanceof SessionRequiredError;
}

function mapApiFieldErrors(
  fieldErrors: readonly { field: string; message: string }[],
): ProfileDraftFieldError[] {
  return fieldErrors.flatMap((error): ProfileDraftFieldError[] => {
    const field = toDraftField(error.field);
    return field ? [{ field, message: error.message }] : [];
  });
}

function toDraftField(field: string): ProfileDraftField | null {
  if (field === 'displayName') {
    return 'displayName';
  }

  if (field === 'skill' || field.startsWith('skill.')) {
    return 'skill';
  }

  return field === 'utr' ? 'utr' : null;
}
