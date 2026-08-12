import type { Pool } from 'pg';

interface PostgisVersionRow {
  version: string;
}

export async function readPostgisVersion(pool: Pool): Promise<string> {
  const result = await pool.query<PostgisVersionRow>('SELECT PostGIS_Version() AS version');
  const version = result.rows[0]?.version;

  if (!version) {
    throw new Error('PostGIS is unavailable or returned no version');
  }

  return version;
}
