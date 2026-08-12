CREATE TABLE eligibility_audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id),
  event_type text NOT NULL DEFAULT 'ELIGIBILITY_RECORDED',
  status text NOT NULL,
  method text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT eligibility_audit_events_one_decision_per_user UNIQUE (user_id),
  CONSTRAINT eligibility_audit_events_type_check
    CHECK (event_type = 'ELIGIBILITY_RECORDED'),
  CONSTRAINT eligibility_audit_events_status_check
    CHECK (status IN ('ELIGIBLE', 'RESTRICTED')),
  CONSTRAINT eligibility_audit_events_method_check
    CHECK (method = 'SELF_ATTESTATION')
);

COMMENT ON TABLE eligibility_audit_events IS
  'Immutable MVP eligibility decisions. Do not store birth dates, identity documents, or raw evidence.';
