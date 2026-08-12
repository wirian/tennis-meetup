import type { Pool } from 'pg';

import type { EligibilityDecision, EligibilityMethod, RecordedEligibilityStatus } from './types.js';

export interface RecordEligibilityDecisionInput {
  method: EligibilityMethod;
  status: RecordedEligibilityStatus;
  userId: string;
}

export interface RecordedEligibilityDecision {
  created: boolean;
  decision: EligibilityDecision;
}

export interface EligibilityRepository {
  recordFirstDecision(input: RecordEligibilityDecisionInput): Promise<RecordedEligibilityDecision>;
}

interface EligibilityDecisionRow {
  method: EligibilityMethod;
  recorded_at: Date;
  status: RecordedEligibilityStatus;
}

export class PostgresEligibilityRepository implements EligibilityRepository {
  public constructor(private readonly pool: Pool) {}

  public async recordFirstDecision(
    input: RecordEligibilityDecisionInput,
  ): Promise<RecordedEligibilityDecision> {
    const inserted = await this.pool.query<EligibilityDecisionRow>(
      `
        INSERT INTO eligibility_audit_events (user_id, status, method)
        VALUES ($1, $2, $3)
        ON CONFLICT (user_id) DO NOTHING
        RETURNING status, method, recorded_at
      `,
      [input.userId, input.status, input.method],
    );
    const insertedRow = inserted.rows[0];

    if (insertedRow) {
      return { created: true, decision: toDecision(insertedRow) };
    }

    const existing = await this.pool.query<EligibilityDecisionRow>(
      `
        SELECT status, method, recorded_at
        FROM eligibility_audit_events
        WHERE user_id = $1
      `,
      [input.userId],
    );
    const existingRow = existing.rows[0];

    if (!existingRow) {
      throw new Error('Eligibility decision conflict returned no record');
    }

    return { created: false, decision: toDecision(existingRow) };
  }
}

function toDecision(row: EligibilityDecisionRow): EligibilityDecision {
  return {
    method: row.method,
    recordedAt: row.recorded_at,
    status: row.status,
  };
}
