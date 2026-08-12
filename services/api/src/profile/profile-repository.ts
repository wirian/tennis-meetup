import { randomUUID } from 'node:crypto';

import type { Pool } from 'pg';

import type { OwnedAuthorizationView } from '../authorization/authorization-service.js';
import type { PlayerProfile, PlayerProfileInput, SkillValue } from './types.js';

export interface ProfileRepository {
  findByUserId(userId: string): Promise<OwnedAuthorizationView<PlayerProfile> | null>;
  upsertForUser(userId: string, input: PlayerProfileInput): Promise<PlayerProfile>;
}

interface PlayerProfileRow {
  created_at: Date;
  display_name: string;
  id: string;
  skill_scale: 'SELF_REPORTED_V1';
  skill_value: SkillValue;
  updated_at: Date;
  user_id: string;
  utr: string | null;
}

export class PostgresProfileRepository implements ProfileRepository {
  public constructor(private readonly pool: Pool) {}

  public async findByUserId(userId: string): Promise<OwnedAuthorizationView<PlayerProfile> | null> {
    const result = await this.pool.query<PlayerProfileRow>(
      `
        SELECT id, user_id, display_name, skill_scale, skill_value, utr, created_at, updated_at
        FROM player_profiles
        WHERE user_id = $1
      `,
      [userId],
    );
    const row = result.rows[0];

    if (!row) {
      return null;
    }

    return {
      ownerUserId: row.user_id,
      resource: toPlayerProfile(row),
    };
  }

  public async upsertForUser(userId: string, input: PlayerProfileInput): Promise<PlayerProfile> {
    const result = await this.pool.query<PlayerProfileRow>(
      `
        INSERT INTO player_profiles (
          id,
          user_id,
          display_name,
          skill_scale,
          skill_value,
          utr
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (user_id)
        DO UPDATE SET
          display_name = EXCLUDED.display_name,
          skill_scale = EXCLUDED.skill_scale,
          skill_value = EXCLUDED.skill_value,
          utr = EXCLUDED.utr,
          updated_at = now()
        RETURNING id, user_id, display_name, skill_scale, skill_value, utr, created_at, updated_at
      `,
      [
        createProfileId(),
        userId,
        input.displayName,
        input.skill.scale,
        input.skill.value,
        input.utr,
      ],
    );
    const row = result.rows[0];

    if (!row) {
      throw new Error('Player profile upsert returned no record');
    }

    return toPlayerProfile(row);
  }
}

export function createProfileId(): string {
  return `prf_${randomUUID().replaceAll('-', '')}`;
}

function toPlayerProfile(row: PlayerProfileRow): PlayerProfile {
  return {
    createdAt: row.created_at,
    displayName: row.display_name,
    id: row.id,
    skill: { scale: row.skill_scale, value: row.skill_value },
    updatedAt: row.updated_at,
    userId: row.user_id,
    utr: row.utr === null ? null : Number(row.utr),
  };
}
