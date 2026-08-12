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

export type WebProfileLoadResult =
  | { draft: PlayerProfileDraft; kind: 'loaded'; profileExists: boolean }
  | { kind: 'load-error'; message: string; retryAllowed: true };

export type WebProfileSubmissionResult =
  | { announcement: string; kind: 'complete'; profile: PlayerProfile }
  | {
      draft: PlayerProfileDraft;
      fieldErrors: ProfileDraftFieldError[];
      focusField: ProfileDraftField;
      kind: 'validation-error';
    }
  | { draft: PlayerProfileDraft; kind: 'save-error'; message: string; retryAllowed: true };

export const webProfileScreens = {
  basicProfile: {
    displayName: {
      describedBy: 'display-name-help display-name-error',
      errorId: 'display-name-error',
      helpId: 'display-name-help',
      helperText: 'This is the name other players will see.',
      label: 'Display name or alias',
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
      describedBy: 'skill-help skill-error',
      errorId: 'skill-error',
      groupLabel: 'Which level best describes your current tennis?',
      helpId: 'skill-help',
      options: profileSkillOptions,
      required: true,
    },
    utr: {
      describedBy: 'utr-help utr-error',
      errorId: 'utr-error',
      helpId: 'utr-help',
      helperText: 'Optional. If entered, other players will see this value labelled Self-reported.',
      inputMode: 'decimal',
      label: 'Self-reported UTR (optional)',
      required: false,
    },
    unknownUtrAction: 'I don’t know my UTR',
  },
  states: {
    errorAnnouncementRole: 'alert',
    loadError: 'We could not load your profile. Try again.',
    loading: 'Loading your profile…',
    saveError: 'We could not save your profile. Your entries are still here. Try again.',
    saving: 'Saving your profile…',
    success: 'Profile saved.',
  },
  submitLabel: 'Save profile',
} as const;

export function createWebProfileFlow(client: AuthenticatedApiClient) {
  const api = createProfileApi(client);

  return {
    load: async (): Promise<WebProfileLoadResult> => {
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
          message: webProfileScreens.states.loadError,
          retryAllowed: true,
        };
      }
    },
    submit: async (draft: PlayerProfileDraft): Promise<WebProfileSubmissionResult> => {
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
          announcement: webProfileScreens.states.success,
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
          message: webProfileScreens.states.saveError,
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
