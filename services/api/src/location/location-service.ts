import type {
  AuthorizationContext,
  AuthorizationService,
} from '../authorization/authorization-service.js';
import type { ProfileRepository } from '../profile/profile-repository.js';
import { RequestValidationError } from '../validation/request-validation.js';
import { LocationNotSupportedError } from './errors.js';
import { encodeAreaCursor } from './location-input.js';
import type { LocationRepository } from './location-repository.js';
import type {
  Area,
  AreaPage,
  AreaSearchInput,
  DeviceCoordinates,
  LocationPreference,
  LocationPreferenceInput,
} from './types.js';

export interface LocationService {
  getOwnPreference(context: AuthorizationContext): Promise<LocationPreference | null>;
  replaceOwnPreference(
    context: AuthorizationContext,
    input: LocationPreferenceInput,
  ): Promise<LocationPreference>;
  resolveArea(coordinates: DeviceCoordinates): Promise<Area>;
  searchAreas(input: AreaSearchInput): Promise<AreaPage>;
}

export function createLocationService(
  locations: LocationRepository,
  profiles: ProfileRepository,
  authorization: AuthorizationService,
): LocationService {
  const getOwnedProfileId = async (context: AuthorizationContext): Promise<string> => {
    const profile = await authorization.authorizeOwnedResource(
      context,
      context.actorUserId,
      async (userId) => profiles.findByUserId(userId),
    );

    return profile.id;
  };

  return {
    getOwnPreference: async (context) => {
      const profileId = await getOwnedProfileId(context);
      return locations.findPreferenceByProfileId(profileId);
    },
    replaceOwnPreference: async (context, input) => {
      const profileId = await getOwnedProfileId(context);
      const preference = await locations.upsertPreference(profileId, input);

      if (!preference) {
        throw new RequestValidationError([
          {
            code: 'INVALID_VALUE',
            field: 'areaId',
            message: 'Choose an area from the approved list.',
          },
        ]);
      }

      return preference;
    },
    resolveArea: async (coordinates) => {
      const area = await locations.resolveArea(coordinates);

      if (!area) {
        throw new LocationNotSupportedError();
      }

      return area;
    },
    searchAreas: async (input) => {
      const areas = await locations.searchAreas(input.query, input.afterId, input.limit + 1);
      const hasNextPage = areas.length > input.limit;
      const items = areas.slice(0, input.limit);
      const lastArea = items.at(-1);

      return {
        items,
        nextCursor: hasNextPage && lastArea ? encodeAreaCursor(lastArea.id) : null,
      };
    },
  };
}
