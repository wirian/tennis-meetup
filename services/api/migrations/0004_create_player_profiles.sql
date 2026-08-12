CREATE TABLE player_profiles (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  skill_scale text NOT NULL,
  skill_value text NOT NULL,
  utr numeric(4, 2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT player_profiles_id_format CHECK (id ~ '^prf_[0-9a-f]{32}$'),
  CONSTRAINT player_profiles_one_per_user UNIQUE (user_id),
  CONSTRAINT player_profiles_display_name_length
    CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  CONSTRAINT player_profiles_display_name_trimmed CHECK (display_name = btrim(display_name)),
  CONSTRAINT player_profiles_display_name_controls CHECK (display_name !~ '[[:cntrl:]]'),
  CONSTRAINT player_profiles_skill_scale_check CHECK (skill_scale = 'SELF_REPORTED_V1'),
  CONSTRAINT player_profiles_skill_value_check
    CHECK (skill_value IN ('BEGINNER', 'DEVELOPING', 'INTERMEDIATE', 'ADVANCED')),
  CONSTRAINT player_profiles_utr_range CHECK (utr IS NULL OR utr BETWEEN 1.00 AND 16.50)
);

COMMENT ON TABLE player_profiles IS
  'Owner-only core matching profile. Location, availability, courts, contact data, and auth identities are stored separately.';

COMMENT ON COLUMN player_profiles.utr IS
  'Optional self-reported and unverified UTR. Never present it as provider-verified.';
