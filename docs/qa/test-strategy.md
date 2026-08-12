# Tennis Meetup Test Strategy

The authoritative MVP scope is in [the product brief](../product/product-brief.md).

## TM-008 pre-implementation review

**Implementation readiness:** Ready as of 12 August 2026. The approved Melbourne catalogue, suburb-level approximation, fixed kilometre radii, manual fallback, and zero-retention coordinate policy close the story-level blockers. Matching thresholds and result ordering remain out of scope until TM-014; court catalogue behavior remains TM-009.

Required coverage includes:

- the 12 stable Melbourne area IDs, active-only manual search, empty results, pagination, and invalid cursor/query/limit handling;
- permission not requested until the explainer action, plus allowed, denied, restricted, unavailable, failed, interrupted, and outside-pilot outcomes;
- coordinate number/type/range boundaries and successful PostGIS coverage resolution, including deterministic resolution when coarse coverage overlaps;
- proof that raw coordinates are resolver-only inputs and never enter preference tables, API responses, field errors, application logs, analytics payloads, or peer projections;
- fixed radius acceptance at 5, 10, 15, 25, and 50 km; rejection of missing, fractional, unsupported, string, and out-of-range values without partial persistence;
- unknown/retired area rejection, one preference per profile, update persistence, profile cascade deletion, and no location history;
- authentication, 18+ eligibility, token-derived ownership, missing-profile behavior, and rejected client ownership/exact-address fields;
- own-profile area/radius visibility and strict exclusion of coordinates, source IDs, and catalogue geometry from all public area/profile shapes;
- web keyboard labels, radio/select semantics, error focus, live announcements, manual-search empty/error states, and preserved drafts across retry/refresh where supported;
- mobile VoiceOver/TalkBack labels, 44-point targets, text scaling, permission interruption/app lifecycle recovery, and manual fallback on iOS and Android.

Automation uses input/service/repository unit tests, API tests, shared-contract tests, platform flow-contract tests, static migration checks, and a PostgreSQL/PostGIS integration test. Real permission prompts, rendered keyboard behavior, screen readers, and app background/foreground transitions remain required once the approved Next.js and Expo runtimes replace the current non-rendered client shells.

## TM-007 pre-implementation review

**Implementation readiness:** Ready as of 12 August 2026. The approved skill, UTR, visibility, and core-profile API decisions close the story-level product blockers. Skill/UTR compatibility remains out of scope until TM-014.

Required coverage includes:

- first save, load, and edit without changing separately managed profile sections;
- display-name trimming and 1-80 character boundaries;
- all four approved skills and rejected missing/unknown values;
- blank UTR plus 1.00/16.50 boundaries, invalid type, range, and precision;
- authentication, 18+ eligibility, token-derived ownership, private not-found behavior, and rejected client ownership/contact/location fields;
- own-profile and peer projections with no auth identity, contact details, or exact location;
- web field association, keyboard focus, loading/error/success announcements, and preserved retry drafts;
- mobile screen-reader labels, hints, error focus, text scaling, interrupted saves, and preserved retry drafts.

Unit, API, contract, and platform-flow automation covers the deterministic behavior. Real PostgreSQL migration execution requires the isolated Docker test database. Rendered keyboard and iOS/Android screen-reader execution remains required after the approved Next.js and Expo runtimes replace the current non-rendered client shells; passing flow-contract tests does not replace that accessibility validation.
