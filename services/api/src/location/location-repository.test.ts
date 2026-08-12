import type { Pool } from 'pg';
import { describe, expect, it, vi } from 'vitest';

import { PostgresLocationRepository } from './location-repository.js';

describe('Postgres location repository', () => {
  it('uses transient coordinates only in the PostGIS resolution query', async () => {
    const query = vi.fn().mockResolvedValue({
      rows: [{ id: 'area_albert-park', label: 'Albert Park' }],
    });
    const repository = new PostgresLocationRepository({ query } as unknown as Pool);

    await expect(
      repository.resolveArea({ latitude: -37.845076, longitude: 144.960792 }),
    ).resolves.toEqual({ id: 'area_albert-park', label: 'Albert Park' });

    const [sql, values] = query.mock.calls[0] as [string, unknown[]];
    expect(sql).toMatch(/ST_Covers|ST_Distance/);
    expect(sql).not.toMatch(/INSERT|UPDATE/i);
    expect(values).toEqual([144.960792, -37.845076]);
  });

  it('persists only profile, approved area, and radius values', async () => {
    const query = vi.fn().mockResolvedValue({
      rows: [{ area_id: 'area_hawthorn', area_label: 'Hawthorn', radius_km: 15 }],
    });
    const repository = new PostgresLocationRepository({ query } as unknown as Pool);

    await repository.upsertPreference('prf_0123456789abcdef0123456789abcdef', {
      areaId: 'area_hawthorn',
      radiusKm: 15,
    });

    const [, values] = query.mock.calls[0] as [string, unknown[]];
    expect(values).toEqual(['prf_0123456789abcdef0123456789abcdef', 'area_hawthorn', 15]);
  });
});
