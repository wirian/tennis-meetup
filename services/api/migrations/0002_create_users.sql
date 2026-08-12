CREATE TABLE users (
  id text PRIMARY KEY,
  auth_issuer text NOT NULL,
  external_subject text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_authenticated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_id_format CHECK (id ~ '^usr_[0-9a-f]{32}$'),
  CONSTRAINT users_auth_identity_unique UNIQUE (auth_issuer, external_subject)
);
