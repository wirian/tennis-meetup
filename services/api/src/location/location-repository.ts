import type { Pool } from 'pg';

import type {
  Area,
  DeviceCoordinates,
  LocationPreference,
  LocationPreferenceInput,
} from './types.js';

export interface LocationRepository {
  findPreferenceByProfileId(profileId: string): Promise<LocationPreference | null>;
  resolveArea(coordinates: DeviceCoordinates): Promise<Area | null>;
  searchAreas(query: string, afterId: string | null, limit: number): Promise<Area[]>;
  upsertPreference(
    profileId: string,
    input: LocationPreferenceInput,
  ): Promise<LocationPreference | null>;
}

interface AreaRow {
  id: string;
  label: string;
}

interface LocationPreferenceRow {
  area_id: string;
  area_label: string;
  radius_km: number;
}

export class PostgresLocationRepository implements LocationRepository {
  public constructor(private readonly pool: Pool) {}

  public async findPreferenceByProfileId(profileId: string): Promise<LocationPreference | null> {
    const result = await this.pool.query<LocationPreferenceRow>(
      `
        SELECT preference.area_id, area.label AS area_label, preference.radius_km
        FROM player_location_preferences AS preference
        INNER JOIN areas AS area ON area.id = preference.area_id
        WHERE preference.profile_id = $1
      `,
      [profileId],
    );
    const row = result.rows[0];

    return row ? toLocationPreference(row) : null;
  }

  public async resolveArea(coordinates: DeviceCoordinates): Promise<Area | null> {
    const result = await this.pool.query<AreaRow>(
      `
        WITH device_location AS (
          SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326) AS point
        )
        SELECT area.id, area.label
        FROM areas AS area
        CROSS JOIN device_location
        WHERE area.active
          AND ST_Covers(area.resolution_coverage, device_location.point)
        ORDER BY ST_Distance(area.centroid, device_location.point::geography), area.id
        LIMIT 1
      `,
      [coordinates.longitude, coordinates.latitude],
    );
    const row = result.rows[0];

    return row ? { id: row.id, label: row.label } : null;
  }

  public async searchAreas(query: string, afterId: string | null, limit: number): Promise<Area[]> {
    const result = await this.pool.query<AreaRow>(
      `
        SELECT id, label
        FROM areas
        WHERE active
          AND label ILIKE '%' || $1 || '%'
          AND ($2::text IS NULL OR id > $2)
        ORDER BY id
        LIMIT $3
      `,
      [query, afterId, limit],
    );

    return result.rows.map((row) => ({ id: row.id, label: row.label }));
  }

  public async upsertPreference(
    profileId: string,
    input: LocationPreferenceInput,
  ): Promise<LocationPreference | null> {
    const result = await this.pool.query<LocationPreferenceRow>(
      `
        WITH upserted AS (
          INSERT INTO player_location_preferences (profile_id, area_id, radius_km)
          SELECT $1, area.id, $3
          FROM areas AS area
          WHERE area.id = $2 AND area.active
          ON CONFLICT (profile_id)
          DO UPDATE SET
            area_id = EXCLUDED.area_id,
            radius_km = EXCLUDED.radius_km,
            updated_at = now()
          RETURNING area_id, radius_km
        )
        SELECT upserted.area_id, area.label AS area_label, upserted.radius_km
        FROM upserted
        INNER JOIN areas AS area ON area.id = upserted.area_id
      `,
      [profileId, input.areaId, input.radiusKm],
    );
    const row = result.rows[0];

    return row ? toLocationPreference(row) : null;
  }
}

function toLocationPreference(row: LocationPreferenceRow): LocationPreference {
  return {
    areaId: row.area_id,
    areaLabel: row.area_label,
    radiusKm: row.radius_km as LocationPreference['radiusKm'],
  };
}
