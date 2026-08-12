CREATE TABLE areas (
  id text PRIMARY KEY,
  label text NOT NULL,
  country_code text NOT NULL,
  region_code text NOT NULL,
  source_name text NOT NULL,
  source_area_id text NOT NULL,
  centroid geography(Point, 4326) NOT NULL,
  resolution_coverage geometry(Polygon, 4326) NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT areas_id_format CHECK (id ~ '^area_[a-z0-9-]+$'),
  CONSTRAINT areas_label_trimmed CHECK (label = btrim(label) AND char_length(label) BETWEEN 1 AND 80),
  CONSTRAINT areas_country_code_check CHECK (country_code = 'AU'),
  CONSTRAINT areas_region_code_check CHECK (region_code = 'VIC'),
  CONSTRAINT areas_source_id_unique UNIQUE (source_name, source_area_id),
  CONSTRAINT areas_label_unique UNIQUE (label)
);

CREATE INDEX areas_active_id_idx ON areas (id) WHERE active;
CREATE INDEX areas_centroid_gist_idx ON areas USING gist (centroid);
CREATE INDEX areas_resolution_coverage_gist_idx ON areas USING gist (resolution_coverage);

COMMENT ON TABLE areas IS
  'API-owned curated approximate areas. Geometry and source identifiers are internal and never returned to clients.';

COMMENT ON COLUMN areas.centroid IS
  'Shared coarse matching point for every player selecting this area; never a player device or home coordinate.';

COMMENT ON COLUMN areas.resolution_coverage IS
  'Coarse envelope derived from the source locality boundary and used only to resolve transient device coordinates.';

INSERT INTO areas (
  id,
  label,
  country_code,
  region_code,
  source_name,
  source_area_id,
  centroid,
  resolution_coverage
)
VALUES
  ('area_albert-park', 'Albert Park', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '100133', ST_SetSRID(ST_MakePoint(144.960792, -37.845076), 4326)::geography, ST_MakeEnvelope(144.942737, -37.853637, 144.978945, -37.837077, 4326)),
  ('area_brighton', 'Brighton', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '100496', ST_SetSRID(ST_MakePoint(144.995693, -37.908417), 4326)::geography, ST_MakeEnvelope(144.980040, -37.932775, 145.008687, -37.883261, 4326)),
  ('area_brunswick', 'Brunswick', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '100526', ST_SetSRID(ST_MakePoint(144.961286, -37.766372), 4326)::geography, ST_MakeEnvelope(144.948738, -37.779143, 144.976993, -37.754219, 4326)),
  ('area_carlton', 'Carlton', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '100679', ST_SetSRID(ST_MakePoint(144.968154, -37.800437), 4326)::geography, ST_MakeEnvelope(144.958477, -37.807910, 144.975722, -37.792247, 4326)),
  ('area_essendon', 'Essendon', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '101127', ST_SetSRID(ST_MakePoint(144.910926, -37.749790), 4326)::geography, ST_MakeEnvelope(144.889484, -37.761118, 144.935055, -37.737310, 4326)),
  ('area_hawthorn', 'Hawthorn', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '101436', ST_SetSRID(ST_MakePoint(145.032081, -37.824791), 4326)::geography, ST_MakeEnvelope(145.014385, -37.845081, 145.046882, -37.812130, 4326)),
  ('area_kew', 'Kew', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '101649', ST_SetSRID(ST_MakePoint(145.033180, -37.803409), 4326)::geography, ST_MakeEnvelope(144.999239, -37.817353, 145.062535, -37.785551, 4326)),
  ('area_kooyong', 'Kooyong', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '101712', ST_SetSRID(ST_MakePoint(145.035844, -37.841362), 4326)::geography, ST_MakeEnvelope(145.031113, -37.844801, 145.040405, -37.837337, 4326)),
  ('area_melbourne-cbd', 'Melbourne CBD', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '102000', ST_SetSRID(ST_MakePoint(144.971516, -37.825046), 4326)::geography, ST_MakeEnvelope(144.951441, -37.855513, 144.989103, -37.799434, 4326)),
  ('area_richmond', 'Richmond', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '102617', ST_SetSRID(ST_MakePoint(145.002465, -37.820323), 4326)::geography, ST_MakeEnvelope(144.988850, -37.834509, 145.016878, -37.809592, 4326)),
  ('area_south-yarra', 'South Yarra', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '102785', ST_SetSRID(ST_MakePoint(144.991866, -37.839220), 4326)::geography, ST_MakeEnvelope(144.975819, -37.848086, 145.006441, -37.827660, 4326)),
  ('area_toorak', 'Toorak', 'AU', 'VIC', 'VICMAP_LOCALITY_2026', '103061', ST_SetSRID(ST_MakePoint(145.017512, -37.841547), 4326)::geography, ST_MakeEnvelope(145.003200, -37.851596, 145.032691, -37.830491, 4326));

CREATE TABLE player_location_preferences (
  profile_id text PRIMARY KEY REFERENCES player_profiles(id) ON DELETE CASCADE,
  area_id text NOT NULL REFERENCES areas(id),
  radius_km smallint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT player_location_preferences_radius_check
    CHECK (radius_km IN (5, 10, 15, 25, 50))
);

CREATE INDEX player_location_preferences_area_radius_idx
  ON player_location_preferences (area_id, radius_km);

COMMENT ON TABLE player_location_preferences IS
  'One owner-controlled approximate area and travel radius per player profile. Raw coordinates and location history are not stored.';
