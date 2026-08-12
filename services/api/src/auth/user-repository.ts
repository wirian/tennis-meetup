import { randomUUID } from 'node:crypto';

import type { Pool } from 'pg';

import type { EligibilityStatus } from '../eligibility/types.js';

export interface ApplicationUser {
  createdAt: Date;
  eligibilityStatus: EligibilityStatus;
  id: string;
}

export interface UserRepository {
  resolveByExternalIdentity(identity: {
    issuer: string;
    subject: string;
  }): Promise<ApplicationUser>;
}

interface UserRow {
  created_at: Date;
  eligibility_status: EligibilityStatus;
  id: string;
}

export class PostgresUserRepository implements UserRepository {
  public constructor(private readonly pool: Pool) {}

  public async resolveByExternalIdentity(identity: {
    issuer: string;
    subject: string;
  }): Promise<ApplicationUser> {
    const result = await this.pool.query<UserRow>(
      `
        WITH resolved_user AS (
          INSERT INTO users (id, auth_issuer, external_subject)
          VALUES ($1, $2, $3)
          ON CONFLICT (auth_issuer, external_subject)
          DO UPDATE SET
            last_authenticated_at = now(),
            updated_at = now()
          RETURNING id, created_at
        )
        SELECT
          resolved_user.id,
          resolved_user.created_at,
          COALESCE(eligibility.status, 'REQUIRED') AS eligibility_status
        FROM resolved_user
        LEFT JOIN eligibility_audit_events AS eligibility
          ON eligibility.user_id = resolved_user.id
      `,
      [createUserId(), identity.issuer, identity.subject],
    );
    const row = result.rows[0];

    if (!row) {
      throw new Error('User identity resolution returned no record');
    }

    return {
      createdAt: row.created_at,
      eligibilityStatus: row.eligibility_status,
      id: row.id,
    };
  }
}

export function createUserId(): string {
  return `usr_${randomUUID().replaceAll('-', '')}`;
}
