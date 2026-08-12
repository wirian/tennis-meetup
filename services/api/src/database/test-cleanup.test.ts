import type { Pool } from 'pg';
import { describe, expect, it, vi } from 'vitest';

import { cleanupTestDatabase } from './test-cleanup.js';

describe('test database cleanup', () => {
  it('refuses to clean a non-test database', async () => {
    const query = vi.fn();
    const pool = { query } as unknown as Pool;

    await expect(cleanupTestDatabase(pool, { environment: 'development' })).rejects.toThrow(
      'Database fixture cleanup is restricted to the test environment',
    );
    expect(query).not.toHaveBeenCalled();
  });
});
