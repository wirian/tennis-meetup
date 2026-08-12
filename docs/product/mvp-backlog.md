# Tennis Meetup MVP v1 Implementation Backlog

**Status:** Approved implementation baseline — Tennis Meetup MVP Backlog v1
**Repository:** `wirian/tennis-meetup`
**Scope:** Backlog planning only. No Jira/GitHub issues or application code are created by this document.

## 1. MVP release

### Release: Tennis Meetup MVP v1

**Release goal:** Validate the complete Tennis Meetup value loop for adults: complete a matching profile, create or find a tennis hit, express/receive interest, accept a player, and continue in WhatsApp.

**Target users:** Adults aged 18+ who want a nearby tennis partner at a compatible level and time, especially players without a dependable local tennis network.

**Core value delivered:** A focused way to find a credible nearby tennis partner using skill/UTR, location, availability, and preferred clubs/courts, then move to WhatsApp after acceptance.

**Must-have capabilities:**

- Web, iOS, and Android access.
- Authenticated 18+ account access.
- Player profile with display name, skill, optional UTR, approximate location, radius, availability, and preferred clubs/courts.
- Create, browse, edit, pause, cancel, and expire Looking for a Hit requests.
- Deterministic nearby discovery using skill, location, availability, and court preferences.
- Express interest, review interested players, accept a player, and create a match/hit.
- View, cancel, and complete hits.
- Authorized WhatsApp handoff after the approved acceptance state.
- Privacy-safe responses, server-side authorization, rate limiting, safe errors, logs, health checks, and high-value automated tests.

**Explicitly deferred:**

- In-app chat or message synchronization.
- Multi-sport UI/functionality.
- Payments, subscriptions, court booking, club management, leagues, ladders, tournaments, events, groups, or doubles coordination.
- Official UTR lookup/verification.
- Full maps, live court inventory, and a court marketplace.
- Push/email suggestion campaigns, recurring calendars, advanced personalization, ML ranking, ratings, reviews, and social feeds.

**Release success criteria:** These are proposed measures/hypotheses, not committed numeric targets.

- Eligible users can complete the minimum profile and create a valid request.
- Active requests receive credible results using the approved skill, location, and availability rules.
- Players can express interest and owners can complete the approved acceptance flow.
- Accepted matches can initiate the WhatsApp handoff without exposing contact details early.
- Players can view, cancel, and complete hit records.
- The core loop is usable on web, iOS, and Android, including location-denied and network-failure paths.
- Poor-match feedback, unwanted-contact reports, privacy complaints, and duplicate/state-conflict failures remain within agreed operating tolerance.

### Planning constraints

- Preliminary sizes are relative only: XS, S, M, L, XL.
- Sizes assume one small cross-platform team and may change when open decisions are resolved.
- Any XL item must be split before implementation starts.
- The approved architecture is a TypeScript monorepo, Next.js web, Expo React Native mobile, Fastify modular-monolith API, managed PostgreSQL/PostGIS, managed auth, curated courts, and no unnecessary infrastructure.

## Final prioritized backlog

`Ready for Development` means the story can be started against the approved contracts and available dependencies. `Not Ready for Development` means a named product, API, operational, or upstream story decision must be resolved first.

| Priority order | ID | Story | Priority | Size | Development status |
|---:|---|---|---|---|---|
| 1 | TM-001 | Initialize the TypeScript monorepo | Must Have | M | **Ready for Development** |
| 2 | TM-002 | Establish PostgreSQL/PostGIS migrations and test database | Must Have | M | **Ready for Development** |
| 3 | TM-003 | Add CI, API health, correlation IDs, and safe logging baseline | Must Have | M | **Ready for Development** |
| 4 | TM-027 | Configure staging/production deployment and secrets | Must Have | M | **Ready for Development** |
| 5 | TM-004 | Register/sign in and maintain authenticated sessions | Must Have | L | **Ready for Development** — Supabase email/password confirmed |
| 6 | TM-005 | Confirm 18+ eligibility before protected matching | Must Have | M | **Ready for Development** — self-attestation policy confirmed |
| 7 | TM-006 | Enforce account ownership across application resources | Must Have | M | **Ready for Development** — TM-004/TM-005 baseline available |
| 8 | TM-007 | Complete and edit the matching profile | Must Have | L | **Ready for Development** — skill/UTR/visibility contract approved and QA-reviewed |
| 9 | TM-008 | Set approximate location and travel radius | Must Have | L | **Ready for Development** — Melbourne location contract approved and QA-reviewed |
| 10 | TM-009 | Select preferred curated clubs and courts | Must Have | M | Not Ready for Development — court operations |
| 11 | TM-010 | Set and manage one-off availability windows | Must Have | M | Not Ready for Development — time-window/expiry rules |
| 12 | TM-011 | Create and publish a Looking for a Hit request | Must Have | L | Not Ready for Development — profile/location/availability contracts |
| 13 | TM-012 | View and manage owned requests | Must Have | M | Not Ready for Development — depends on TM-011 |
| 14 | TM-013 | Cancel and expire requests safely | Must Have | S | Not Ready for Development — expiry semantics |
| 15 | TM-014 | Browse nearby compatible requests | Must Have | L | Not Ready for Development — matching rules |
| 16 | TM-016 | Express interest once in an open request | Must Have | M | Not Ready for Development — depends on discovery/authorization |
| 17 | TM-017 | Review interested players on an owned request | Must Have | M | Not Ready for Development — visibility/safety policy |
| 18 | TM-018 | Accept one player and create the canonical Match/Hit | Must Have | L | Not Ready for Development — acceptance mode/interest policy |
| 19 | TM-019 | Confirm a match when mutual confirmation is selected | Conditional | S | Not Ready for Development — acceptance mode |
| 20 | TM-020 | View My Hits and lifecycle status | Must Have | M | Not Ready for Development — hit status semantics |
| 21 | TM-021 | Cancel an accepted hit | Must Have | S | Not Ready for Development — hit lifecycle semantics |
| 22 | TM-022 | Complete an accepted hit | Must Have | S | Not Ready for Development — hit lifecycle semantics |
| 23 | TM-023 | Continue to WhatsApp after the accepted match state | Must Have | L | Not Ready for Development — contact/consent/deep-link contract |
| 24 | TM-024 | Enforce privacy-safe peer responses and contact gating | Must Have | M | Not Ready for Development — visibility/contact decisions |
| 25 | TM-025 | Block and report a player | Must Have | M | Not Ready for Development — moderation policy |
| 26 | TM-026 | Apply rate limits and abuse-safe operational controls | Must Have | M | Not Ready for Development — final thresholds/operations |
| 27 | TM-015 | Surface explainable in-product suggestions | Should Have | S | Not Ready for Development — depends on TM-014 |
| 28 | TM-028 | Run cross-platform release hardening and MVP smoke suite | Must Have | L | Not Ready for Development — QA scope and release decisions |

## 2. Confirmed requirements, assumptions, and open decisions

### Confirmed requirements

- Tennis-first, adults 18+, web/iOS/Android.
- Explicit 18+ self-attestation stores only status, method, and timestamp; under-18 decisions are not self-reversible.
- Matching primarily uses skill/UTR, location/proximity, and availability.
- Core profiles require one `SELF_REPORTED_V1` value: `BEGINNER`, `DEVELOPING`, `INTERMEDIATE`, or `ADVANCED`.
- UTR is optional, self-reported, unverified, and validated from 1.00 through 16.50 inclusive with no more than two decimal places.
- Display name, skill, and entered UTR are visible only in authenticated matching/request contexts; clients label UTR **Self-reported** and never expose exact location or contact details through the profile contract.
- Users can create Looking for a Hit requests.
- Users can select preferred nearby clubs/courts.
- WhatsApp is used after the accepted match state; no in-app chat.
- Future sports should not be blocked technically, but multi-sport is not MVP.
- REST/JSON `/api/v1` contract, bearer token validation, server-side authorization, opaque IDs, RFC3339 times, cursor pagination, idempotent writes, PostGIS discovery, curated court data, and privacy-safe location are the current technical baseline.

### Assumptions used for planning

- One active accepted player per request in MVP; doubles/multiple acceptance is deferred.
- Exact timing and court logistics happen in WhatsApp after acceptance.
- Manual area entry supports the confirmed Melbourne pilot; curated-court coverage remains an assumption until TM-009.
- One profile supplies defaults for multiple requests; a request snapshots matching inputs at publish time.
- Profile photos, biographies, ratings, reviews, and social fields are not MVP contract fields.

### Open questions that affect readiness

1. Skill/UTR compatibility thresholds and matching behavior when one player has no UTR.
2. Court-data ownership, identifiers, coverage, and update process.
3. Availability window format, time zones, expiry, and Upcoming/Active semantics.
4. One-sided versus mutual acceptance and treatment of other interests.
5. WhatsApp contact source, consent, URL/deep-link format, fallback, and expiry.
6. Report/block moderation workflow, roles, escalation, and retention.
7. Proactive suggestion channel, frequency, and notification permission.

## 3. Epic summary

| Epic | Name | Goal/value | Dependencies | Completion criteria |
|---|---|---|---|---|
| TM-E01 | Project Foundation | Establish a runnable, testable, deployable monorepo baseline. | Approved architecture. | Workspace, DB migrations, CI, health, logging, and environments work. |
| TM-E02 | Authentication & Account | Let eligible adults register/sign in and access protected areas. | Supabase project configuration and age policy. | Sessions, User mapping, eligibility, and ownership checks work on all clients. |
| TM-E03 | Player Profile | Capture the minimum information needed to match a player. | Skill/UTR decision; profile API. | User can complete/edit a privacy-safe profile. |
| TM-E04 | Location & Courts | Support approximate proximity and preferred places. | Location representation; court data source. | User can use permission or manual area entry and select curated courts. |
| TM-E05 | Availability | Capture usable, time-zone-aware availability. | Availability/expiry decision. | User can add/edit/remove valid windows used by matching. |
| TM-E06 | Looking for a Hit | Let players create and manage active requests. | Profile, location, availability, API contract. | Requests have correct lifecycle and stale-state behavior. |
| TM-E07 | Hit Discovery & Matching | Surface compatible nearby requests and explain why. | Profile, PostGIS, skill/availability rules. | Search is privacy-safe, deterministic, paginated, and testable. |
| TM-E08 | Interest & Match Confirmation | Convert interest into one accepted player/match. | Acceptance mode, interest API, concurrency rules. | Owner can review/accept and the canonical Match/Hit state is created. |
| TM-E09 | Hit Management | Let players see and manage accepted hits. | Match/Hit lifecycle. | My Hits, cancel, complete, and terminal states work. |
| TM-E10 | WhatsApp Handoff | Move accepted players to WhatsApp safely. | Contact consent, deep-link format, match state. | Authorized participants receive the approved handoff and safe fallback. |
| TM-E11 | Safety, Privacy & Abuse Prevention | Protect users and sensitive data. | Moderation policy, visibility rules. | Privacy gates, blocks/reports, rate limits, and redaction are verified. |
| TM-E12 | Release & Operational Readiness | Make the MVP releasable and supportable. | All critical path work. | Cross-platform smoke tests, monitoring, deployment, and runbook are complete. |

## 4. Prioritized story backlog

Priority values are **Must Have**, **Should Have**, **Could Have**, or **Later**. “Not Ready” means implementation must wait for the named decision; it is not a reason to silently choose a rule.

## TM-E01 — Project Foundation

### TM-001 — Initialize the TypeScript monorepo

- **Type:** Technical story
- **Outcome:** Developers can install, run, lint, typecheck, and test the agreed web, mobile, API, and shared packages from one repository.
- **Description:** Create the minimum workspace structure from Technical Architecture v1 without adding speculative services.
- **Acceptance criteria:**
  - Given a clean checkout, When a developer follows the README setup, Then workspace dependencies install without committed secrets.
  - The workspace contains `apps/web`, `apps/mobile`, `services/api`, shared packages, and documentation boundaries.
  - Format, lint, typecheck, and unit-test commands run consistently from the workspace.
  - Web, mobile, and API have environment templates that identify required variables without real values.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** None beyond approved architecture.
- **Technical tasks:** pnpm workspace; TypeScript configs; shared lint/format/test config; minimal app/service shells; setup README.
- **QA considerations:** Clean-checkout setup; missing-env behavior; no secret leakage in repository.
- **References:** Technical Architecture — Repository Structure; Product Brief — platform scope.
- **Assumptions/open questions:** Exact package naming is implementation detail.
- **Development status:** **Ready for Development**.

### TM-002 — Establish PostgreSQL/PostGIS migrations and test database

- **Type:** Technical story
- **Outcome:** The API has a repeatable local/staging database foundation for transactional and nearby data.
- **Description:** Add migration execution, PostGIS enablement, connection configuration, and test-database lifecycle. Do not implement all feature tables here.
- **Acceptance criteria:**
  - A clean database can enable PostGIS and run versioned migrations.
  - Migrations fail clearly and do not silently skip versions.
  - API integration tests can run against PostgreSQL/PostGIS rather than only mocks.
  - Development and test databases are isolated from production credentials.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-001.
- **Technical tasks:** migration runner; local container config; typed DB config; PostGIS smoke query; test fixture cleanup.
- **QA considerations:** clean migration, repeated migration, rollback/forward-fix procedure, connection failure.
- **References:** Technical Architecture — Database; Integration Design — Location and nearby search.
- **Assumptions/open questions:** Final schema belongs to feature stories and API decisions.
- **Development status:** **Ready for Development**.

### TM-003 — Add CI, API health, correlation IDs, and safe logging baseline

- **Type:** Technical story
- **Outcome:** Every change is checked automatically and production failures can be diagnosed without logging sensitive data.
- **Acceptance criteria:**
  - Pull requests run format/lint, typecheck, unit tests, API contract checks, and migration validation.
  - API exposes liveness and readiness checks without returning sensitive data.
  - API accepts or generates `X-Correlation-Id` and returns it in responses.
  - Structured logs include route, status, latency, and correlation ID but exclude tokens, phone data, WhatsApp URLs, exact coordinates, and raw provider payloads.
  - Unexpected errors return a safe `500` response with a correlation ID.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-001, TM-002.
- **Technical tasks:** GitHub Actions; health routes; logging middleware; error boundary; monitoring SDK configuration; redaction tests.
- **QA considerations:** correlation propagation; health behavior when DB is unavailable; sensitive-field redaction.
- **References:** Technical Architecture — Observability/Testing; Integration Design — Errors and Observability.
- **Assumptions/open questions:** Final monitoring vendor may be Sentry or equivalent.
- **Development status:** **Ready for Development**.

## TM-E02 — Authentication & Account

### TM-004 — Register/sign in and maintain authenticated sessions

- **User story:** As an adult player, I want to register or sign in on web or mobile, so that I can use protected matching features.
- **Description:** Integrate the approved managed auth provider, map provider subjects to internal Users, and protect client routes/API calls.
- **Acceptance criteria:**
  - Given valid provider credentials, When the user signs in, Then web and mobile obtain a valid session and the API resolves the internal User.
  - Unauthenticated users cannot access profile, requests, interests, matches, hits, or safety APIs.
  - Expired/invalid tokens produce a safe sign-in/recovery path and do not retry unchanged writes.
  - The API ignores client-supplied ownership IDs and derives ownership from the authenticated subject.
  - Sign-out clears the client session and protected screens require sign-in again.
- **Priority:** Must Have
- **Size:** L
- **Dependencies:** TM-001, TM-003.
- **Technical tasks:** provider adapter; web session; mobile secure storage; API JWT verification; User upsert; protected route guards; auth integration tests.
- **QA considerations:** web/mobile login; token expiry; wrong audience/issuer; cross-user access; provider outage.
- **References:** Architecture — Authentication; Integration Design — Authentication and `/me`.
- **Confirmed implementation decision:** Supabase Auth with email/password, email verification, and password recovery. Phone and social sign-in are deferred.
- **Development status:** **Ready for Development**.

### TM-005 — Confirm 18+ eligibility before protected matching

- **User story:** As a user, I want to confirm that I am 18 or older, so that the MVP maintains its adult-only boundary.
- **Description:** Implement the approved eligibility flow and server-side gate for peer-facing actions.
- **Acceptance criteria:**
  - Given eligibility is incomplete, When the user attempts matching actions, Then the API returns `403 ELIGIBILITY_REQUIRED` and the client routes to eligibility.
  - Given the user is under 18, When eligibility is submitted, Then access to MVP matching features is blocked with `403 AGE_RESTRICTED`.
  - Given an eligible user, When the user opens protected areas, Then the API permits access according to normal authorization.
  - Eligibility state and method are auditable without storing identity documents unless separately approved.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-004.
- **Technical tasks:** eligibility schema/API; client gate; authorization middleware; audit event; tests for incomplete/eligible/restricted states.
- **QA considerations:** bypass attempts from client; direct API access; state changes after sign-in; privacy of evidence.
- **References:** Product Brief — 18+; UX Flow A; Integration Design — eligibility contract.
- **Confirmed implementation decision:** Use explicit self-attestation with **I confirm I am 18 or older** and **I am under 18**. Store only status, method, and timestamp; collect no date of birth or identity documents. An under-18 restriction is not self-reversible.
- **Development status:** **Ready for Development**.

### TM-006 — Enforce account ownership across application resources

- **User story:** As a player, I want my profile and requests to belong to my account, so that another user cannot edit or expose them.
- **Description:** Apply server-side ownership and relationship authorization across profile, request, interest, match, hit, and safety resources.
- **Acceptance criteria:**
  - A user can read/update only their own profile and preferences.
  - A non-owner cannot edit, pause, resume, or cancel another user's request.
  - Only a request owner can review its interested players.
  - Only match participants can read a match/hit or request a WhatsApp handoff.
  - Unauthorized access returns a safe `403` or privacy-preserving `404` according to the API contract.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-004, TM-005.
- **Technical tasks:** authorization policy helpers; route guards; ownership queries; negative API tests; authorization audit logging.
- **QA considerations:** horizontal-access tests for every resource and both clients.
- **References:** Architecture — Authorization; Integration Design — Authorization boundaries.
- **Assumptions/open questions:** Admin/moderation roles are private operational work.
- **Implementation note:** The shared current-actor, owner, participant, privacy-preserving 404, forbidden-action, and redacted audit foundation is implemented. Each dependent resource story must supply its concrete transaction-scoped lookup and horizontal-access API tests; TM-006 remains a cross-story closure check until those resources exist.
- **Development status:** **Ready for Development** — TM-004 and TM-005 dependencies are available.

## TM-E03 — Player Profile

### TM-007 — Complete and edit the matching profile

- **User story:** As a tennis player, I want to save my display name, skill level, and optional UTR, so that suitable players can be found.
- **Description:** Implement the profile form and API contract with plain-language guidance, optional unverified UTR, and privacy-safe response shapes.
- **Acceptance criteria:**
  - An eligible authenticated user can create and later load their profile using a trimmed display name of 1-80 characters and one approved self-reported skill value: Beginner, Developing, Intermediate, or Advanced.
  - Before the first save, `GET /me/profile` returns the privacy-safe not-found response; a later `PUT /me/profile` creates the profile for the authenticated user without accepting a client-supplied owner ID.
  - UTR can be omitted or `null`; when entered it must be a number from 1.00 through 16.50 inclusive with no more than two decimal places. Invalid type, range, precision, skill, display name, or unrecognized fields produce field-level validation errors and do not persist a partial update.
  - Updating display name, skill, or UTR changes only the core profile. It does not clear location, availability, or preferred-court sections managed by later stories.
  - Required/restricted users cannot access the profile endpoints, and one user cannot read or update another user's profile through client-supplied identifiers.
  - Own-profile responses contain the approved aggregate shape; peer projections contain only display name, skill, and optional UTR and never contain owner/auth identifiers, exact location, or contact information. Clients label entered UTR **Self-reported**.
  - Web keyboard users and mobile screen-reader users can identify, complete, and correct every field; validation is associated with its field, focus/announcement behavior is defined, entered values survive an API failure, and success is announced clearly.
- **Priority:** Must Have
- **Size:** L
- **Dependencies:** TM-005, TM-006; approved skill/UTR/visibility decision.
- **Technical tasks:** profile schema/migration; `GET/PUT /me/profile`; web/mobile forms; validation; profile response projections; unit/API/component tests.
- **QA considerations:** empty/invalid UTR; text scaling; focus on errors; cross-user visibility.
- **References:** Product Brief — profile/matching inputs; UX S05-S06; API Design — profile contract.
- **Assumptions/open questions:** Compatibility thresholds and missing-UTR matching behavior remain deferred to TM-014 and are not part of this story.
- **QA readiness:** Reviewed 12 August 2026. Happy path, update persistence, validation boundaries, authentication/eligibility, horizontal access, privacy projections, accessibility, loading, interruption, failure, and retry coverage are defined. No story-level blocker remains.
- **Development status:** **Ready for Development** — approved 12 August 2026.

## TM-E04 — Location & Courts

### TM-008 — Set approximate location and travel radius

- **User story:** As a player, I want to choose where I play and how far I will travel, so that nearby requests are relevant without exposing my home location.
- **Description:** Implement location permission explanation, OS permission path, manual area fallback, radius preference, and privacy-safe API storage.
- **Acceptance criteria:**
  - The initial catalogue contains the approved Melbourne pilot areas: Melbourne CBD, Albert Park, Carlton, Richmond, South Yarra, Toorak, Kooyong, Hawthorn, Kew, Brunswick, Essendon, and Brighton, each with a stable API-owned `area_` ID.
  - The client shows a plain-language explainer before requesting location permission. When permission is allowed, transient device coordinates resolve to an approved approximate area before a separate preference save.
  - Raw device coordinates are never persisted, returned, or written to application logs. Profile storage contains only `areaId` and `radiusKm`; profile deletion removes the preference and no location history is retained.
  - When permission is denied, restricted, unavailable, fails, or resolves outside the pilot coverage, the user can search the curated area catalogue manually and continue.
  - Radius is required in kilometres and accepts only 5, 10, 15, 25, or 50 km, with 15 km as the initial default. Invalid values and retired/unknown area IDs produce field-level validation errors without partial persistence.
  - Own-profile responses show the selected area label and radius. Peer APIs never expose raw coordinates, an exact home location, catalogue geometry, or source-provider identifiers.
  - Discovery can later use the saved area's shared coarse centroid and radius without raw latitude/longitude query parameters; matching thresholds and ordering remain TM-014.
  - Web keyboard users and mobile screen-reader users can identify, complete, and correct the fields; permission, loading, empty, error, manual-fallback, and save-confirmation behavior is defined and preserves the user's draft.
- **Priority:** Must Have
- **Size:** L
- **Dependencies:** TM-002, TM-004, TM-005, TM-006, TM-007; approved Melbourne location contract.
- **Technical tasks:** area model/API; PostGIS representation/index; web/mobile permission adapters; manual search UI; privacy projection; geospatial tests.
- **QA considerations:** all permission states; boundary radius; no exact location in response/logs; offline/manual entry.
- **References:** Product Brief — location/radius; UX S07/S29; Architecture — PostGIS; API Design — location contract.
- **Assumptions/open questions:** Vicmap locality data is the reviewed offline seed source, not a runtime dependency. Pilot catalogue operations/refresh ownership remains an operational question and does not expand TM-008 into court-data management. Matching distance thresholds and relevance ordering remain deferred to TM-014.
- **QA readiness:** Reviewed 12 August 2026. Happy path, permission alternatives, transient-coordinate privacy, manual search, fixed-radius boundaries, unknown/retired areas, owner authorization, pagination, loading/empty/error/confirmation states, draft preservation, and accessibility metadata are defined. No story-level blocker remains.
- **Development status:** **Ready for Development** — approved and QA-reviewed 12 August 2026.

### TM-009 — Select preferred curated clubs and courts

- **User story:** As a player, I want to select nearby preferred clubs or courts, so that matching suggests practical places to play.
- **Description:** Serve an API-owned curated catalog and let users search/select places without booking or map functionality.
- **Acceptance criteria:**
  - The client can search active courts by approved area/query and select one or more places.
  - Selected courts persist against the user's profile/request and can be removed.
  - Retired or unknown court IDs cannot be selected for a new request.
  - The UI explains that selection does not reserve a court.
  - Court responses do not expose provider-specific IDs or internal coordinates.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-002, TM-008; curated data ownership decision.
- **Technical tasks:** Court/Area schema and seed import; `GET /courts`/`GET /locations/areas`; web/mobile search/select; API validation; import tests.
- **QA considerations:** empty catalog; inactive court; duplicate selection; missing-place messaging; accessibility of multi-select.
- **References:** Product Brief — preferred clubs/courts; UX S09; Architecture — curated court data; API Design — courts.
- **Assumptions/open questions:** Initial data source, coverage, and update owner are unresolved.
- **Development status:** **Not Ready for Development** until court operations are defined.

## TM-E05 — Availability

### TM-010 — Set and manage one-off availability windows

- **User story:** As a player, I want to enter times when I can play, so that matching can find a mutually workable window.
- **Description:** Capture date/time windows with explicit timezone, edit/remove controls, and profile defaults for request creation.
- **Acceptance criteria:**
  - A user can add one or more approved one-off windows with start, end, and time zone.
  - End must be after start; malformed or ambiguous times are rejected with field errors.
  - The user can edit/remove a window and sees the resulting summary before saving.
  - Availability is persisted in UTC with the source IANA timezone retained.
  - Expired windows are not used for discovery or new active requests.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-002, TM-007; availability/expiry decision.
- **Technical tasks:** availability schema/API; timezone validation; web/mobile date/time controls; overlap helpers; unit/API/component tests.
- **QA considerations:** time-zone boundaries; end-before-start; past windows; daylight-saving transition where applicable.
- **References:** Product Brief — availability; UX S08; API Design — availability contract.
- **Assumptions/open questions:** Recurring availability is deferred; exact expiry rules are unresolved.
- **Development status:** **Not Ready for Development** until time-window and expiry rules are approved.

## TM-E06 — Looking for a Hit

### TM-011 — Create and publish a Looking for a Hit request

- **User story:** As a player, I want to publish when and where I want to play, so that suitable nearby players can find me.
- **Description:** Prefill approved profile values, allow request-specific edits, review the summary, and create an `OPEN` request with a matching-input snapshot.
- **Acceptance criteria:**
  - A complete eligible profile can start a request with skill, location/radius, at least one availability window, and optional preferred courts.
  - The review step shows the values that will be published and allows section-level editing.
  - A successful submission creates exactly one `OPEN` request and returns its canonical ID/state.
  - Retry after timeout cannot create a duplicate when the same idempotency key is reused.
  - Other players see only the approved privacy-safe request view.
  - Publish failure preserves entered values and provides a retry path.
- **Priority:** Must Have
- **Size:** L
- **Dependencies:** TM-007, TM-008, TM-009, TM-010, TM-006.
- **Technical tasks:** `POST /hit-requests`; request snapshot schema; web/mobile three-step flow; review/error states; transaction/idempotency; API/component/E2E tests.
- **QA considerations:** missing profile data; duplicate publish; field-level errors; offline/timeout; privacy projection.
- **References:** UX Flow C; Integration Design — create request; API `POST /hit-requests`.
- **Assumptions/open questions:** Request expiry and acceptance mode may affect response states.
- **Development status:** **Not Ready for Development** until profile/location/availability contracts are approved.

### TM-012 — View and manage owned requests

- **User story:** As a player, I want to see and update my requests, so that I can keep opportunities current.
- **Description:** Provide My Requests, request detail, edit, pause, and resume actions for allowed states.
- **Acceptance criteria:**
  - The user can list their requests by active, paused, expired, cancelled, or matched status.
  - Open/paused requests can be edited only by the owner.
  - Pause changes `OPEN` to `PAUSED`; resume changes `PAUSED` to `OPEN` only when the request is still valid.
  - Attempts to edit/pause/resume terminal or unavailable requests return `409` and the client refreshes state.
  - Empty lists distinguish no data from loading/error.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-011, TM-006.
- **Technical tasks:** owned-request query; PATCH/pause/resume endpoints; web/mobile list/detail; state-action policy; tests.
- **QA considerations:** owner/non-owner; stale state; empty/loading/error; web/mobile responsive behavior.
- **References:** UX S18; API request lifecycle; Architecture — state transitions.
- **Assumptions/open questions:** Profile edits do not silently mutate existing request snapshots.
- **Development status:** **Not Ready for Development** until TM-011 is implemented.

### TM-013 — Cancel and expire requests safely

- **User story:** As a player, I want to cancel an outdated request, and I want stale requests to stop appearing, so that players do not act on invalid opportunities.
- **Description:** Implement owner cancellation and server-enforced expiry for open/paused requests.
- **Acceptance criteria:**
  - Owner cancellation transitions an allowed request to `CANCELLED` and removes it from discovery.
  - Expired availability/end time prevents new interest and removes the request from discovery.
  - Terminal requests cannot be resumed or edited.
  - Repeated cancellation is idempotent with the same key; a conflicting terminal action returns `409`.
  - A user sees a clear cancellation/expiry confirmation and recovery path.
- **Priority:** Must Have
- **Size:** S
- **Dependencies:** TM-012, TM-010.
- **Technical tasks:** state transition service; expiry query rules; cancel endpoint; transaction tests; client confirmation UI.
- **QA considerations:** boundary at expiry; cancel vs interest/accept race; repeated action; stale detail page.
- **References:** UX Flow H/request lifecycle; API Design — request states.
- **Assumptions/open questions:** Exact expiry calculation is open.
- **Development status:** **Not Ready for Development** until expiry semantics are approved.

## TM-E07 — Hit Discovery & Matching

### TM-014 — Browse nearby compatible requests

- **User story:** As a player, I want to browse nearby compatible Looking for a Hit requests, so that I can choose a realistic option.
- **Description:** Implement privacy-safe PostGIS discovery with saved-profile defaults, filters, pagination, sorting, match reasons, and empty/error states.
- **Acceptance criteria:**
  - Eligible users can request nearby active requests using saved area/radius by default.
  - Results apply approved skill, availability, court, radius, block, self-request, and duplicate-interest rules.
  - Results return approximate area/distance band and match reasons, not exact peer coordinates/contact data.
  - `cursor`/`limit` pagination is stable and honors the maximum limit.
  - No results, invalid filters, database failure, and stale requests produce distinct states.
- **Priority:** Must Have
- **Size:** L
- **Dependencies:** TM-008, TM-009, TM-010, TM-011, TM-006; matching rules.
- **Technical tasks:** PostGIS query/indexes; discovery endpoint; deterministic sort; response projection; web/mobile request list/detail; API/integration/E2E tests.
- **QA considerations:** radius boundary; availability overlap; skill missing/optional UTR; blocked/self requests; pagination; privacy.
- **References:** UX Flow B; Architecture — PostGIS; Integration Design — nearby search.
- **Assumptions/open questions:** Skill thresholds, radius limits, and sort weighting remain open.
- **Development status:** **Not Ready for Development** until matching rules are approved.

### TM-015 — Surface explainable in-product suggestions

- **User story:** As a player, I want suitable requests or players suggested to me, so that I do not have to search repeatedly.
- **Description:** Reuse the deterministic discovery contract with `view=suggested`; keep suggestions in-product and avoid push/ML infrastructure.
- **Acceptance criteria:**
  - Home can request suggested results using the same privacy and compatibility rules as nearby browsing.
  - Each suggestion includes one or more understandable match reasons.
  - Empty suggestions explain that supply or compatibility may be limited and offer browse/filter/create-request actions.
  - No notification permission or background worker is required by this story.
- **Priority:** Should Have
- **Size:** S
- **Dependencies:** TM-014.
- **Technical tasks:** suggested view ordering; Home cards; component/API tests; instrumentation for views/acceptance.
- **QA considerations:** consistency with nearby filters; no suggestion of blocked/stale/self requests; empty state.
- **References:** Product Brief — proactive suggestions; UX Home/Suggested matches; Integration Design — `view=suggested`.
- **Assumptions/open questions:** Notification channel/frequency is deferred and open.
- **Development status:** **Not Ready for Development** until TM-014 is implemented; push/email remains Later.

## TM-E08 — Interest & Match Confirmation

### TM-016 — Express interest once in an open request

- **User story:** As a player, I want to express interest in a request, so that the request owner can decide whether we should connect.
- **Description:** Create an idempotent interest for an eligible non-owner and show the sent state without exposing contact information.
- **Acceptance criteria:**
  - An eligible user can express interest in a visible `OPEN` request.
  - The API rejects self-interest, inactive/expired requests, blocked relationships, and duplicate active interest.
  - Repeating the same request with the same idempotency key returns the original result; a different duplicate key returns `409 INTEREST_ALREADY_EXISTS`.
  - The client changes the action to `Interest sent` and does not open WhatsApp.
  - The API returns only the request/interest data allowed to the interested player.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-014, TM-005, TM-006.
- **Technical tasks:** Interest schema/unique constraint; endpoint; client action/state; idempotency; API/component/E2E tests.
- **QA considerations:** duplicate/self/blocked/expired; timeout reconciliation; no contact disclosure.
- **References:** UX Flow D; API Design — interest lifecycle.
- **Assumptions/open questions:** Interest withdrawal is deferred unless approved.
- **Development status:** **Not Ready for Development** until discovery and authorization contracts are implemented.

### TM-017 — Review interested players on an owned request

- **User story:** As a request owner, I want to review interested players, so that I can choose a suitable person to accept.
- **Description:** Provide owner-only interested-player list and player review with approved matching fields and safety actions.
- **Acceptance criteria:**
  - Only the request owner can list interests for that request.
  - Each candidate shows only approved display name/alias, skill/UTR, approximate area/distance band, availability overlap, preferred courts, and match reasons.
  - The owner can review, decline, report, or block according to approved safety rules.
  - Empty, stale, blocked, and no-longer-available candidates are handled without exposing hidden data.
  - The UI is keyboard and screen-reader operable and does not require swipe gestures.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-016, TM-006, TM-009.
- **Technical tasks:** owner interest endpoint/projection; web/mobile review screens; decline action; safety entry points; API/component tests.
- **QA considerations:** cross-owner authorization; state changed while viewing; candidate privacy; focus after action.
- **References:** UX Flow E; API `GET /hit-requests/{id}/interests`.
- **Assumptions/open questions:** Final profile visibility and moderation outcomes are open.
- **Development status:** **Not Ready for Development** until visibility/safety policy is approved.

### TM-018 — Accept one player and create the canonical Match/Hit

- **User story:** As a request owner, I want to accept an interested player, so that we have a confirmed next step and can move to WhatsApp.
- **Description:** Implement the acceptance transaction, canonical Match/Hit creation, request transition, and interested-player updates.
- **Acceptance criteria:**
  - Only the request owner can accept an active interest for their own open request.
  - The API locks/rechecks request and interest state before creating Match and Hit.
  - A successful action creates exactly one canonical Match and Hit and returns their current status.
  - A competing acceptance/cancel/expiry returns `409` to the losing action and leaves one canonical state.
  - Other active interests are updated according to the approved rule and no longer offer acceptance for a closed request.
  - Handoff is available only when the returned Match state is the final accepted state.
- **Priority:** Must Have
- **Size:** L
- **Dependencies:** TM-017, TM-013, TM-006; acceptance mode decision.
- **Technical tasks:** transaction/row lock; Match/Hit schema; state service; interest updates; endpoint; web/mobile confirmation; concurrency/API/E2E tests.
- **QA considerations:** race conditions; duplicate accept; stale request; other interest handling; authorization; no early handoff.
- **References:** UX Flow E; Architecture — core flow; API Design — acceptance/concurrency.
- **Assumptions/open questions:** One accepted player per request is MVP assumption.
- **Development status:** **Not Ready for Development** until acceptance mode and other-interest policy are resolved.

### TM-019 — Confirm a match when mutual confirmation is selected

- **User story:** As an interested player, I want to confirm an accepted invitation when required, so that both players consent before WhatsApp is enabled.
- **Description:** Conditional branch for `POST /matches/{matchId}/confirm`; if owner acceptance is final, this story is removed from MVP scope.
- **Acceptance criteria:**
  - When mutual confirmation is enabled, owner acceptance produces `AWAITING_CONFIRMATION` and no handoff is available.
  - Only the invited participant can confirm their own pending Match.
  - Confirmation transitions Match to `CONFIRMED`, creates/activates the Hit state, and enables handoff.
  - Repeated confirmation is idempotent; confirmation after cancellation/expiry returns `409`.
- **Priority:** Must Have if mutual confirmation is selected; Later otherwise.
- **Size:** S
- **Dependencies:** TM-018; acceptance-mode decision.
- **Technical tasks:** conditional endpoint/state; client awaiting screen; API/state tests.
- **QA considerations:** wrong participant; duplicate confirm; cancel/confirm race; handoff gating.
- **References:** UX S21-S22; API `POST /matches/{matchId}/confirm`.
- **Assumptions/open questions:** This story is not ready until product chooses acceptance mode.
- **Development status:** **Not Ready for Development**.

## TM-E09 — Hit Management

### TM-020 — View My Hits and lifecycle status

- **User story:** As a matched player, I want to view my upcoming and active hits, so that I know what needs attention.
- **Description:** Provide participant-only Match/Hit list/detail with approved statuses and clear next actions.
- **Acceptance criteria:**
  - Only participants can list or view a Hit.
  - The UI distinguishes awaiting confirmation, upcoming, active, completed, and cancelled states as supported by the final lifecycle rule.
  - Each hit shows the other player's approved summary, availability, preferred courts, current status, and WhatsApp action when eligible.
  - Empty, stale, loading, and error states are distinct.
  - Returning from WhatsApp refreshes state but does not claim that a message or hit occurred.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-018 or TM-019, TM-006; hit status decision.
- **Technical tasks:** `GET /me/hits`/`GET /hits/{id}`; web/mobile My Hits; status projection; tests.
- **QA considerations:** participant authorization; state changes in another session; mobile/web layout; privacy.
- **References:** UX Flow G; API Hit resources.
- **Assumptions/open questions:** Exact Upcoming/Active semantics remain open because logistics occur in WhatsApp.
- **Development status:** **Not Ready for Development** until hit status semantics are approved.

### TM-021 — Cancel an accepted hit

- **User story:** As a participant, I want to cancel a hit, so that it no longer appears active when plans change.
- **Description:** Implement participant-authorized cancellation with confirmation, transaction safety, and no automatic WhatsApp message.
- **Acceptance criteria:**
  - An authorized participant can cancel only a cancellable Hit.
  - Confirmation explains that the other player may still need to be told in WhatsApp.
  - Cancellation is idempotent and removes the hit from active/upcoming views.
  - Completion, repeated cancellation, or conflicting acceptance returns `409` without corrupting state.
  - The API does not send an unapproved WhatsApp message.
- **Priority:** Must Have
- **Size:** S
- **Dependencies:** TM-020.
- **Technical tasks:** `POST /hits/{id}/cancel`; state lock; client confirmation; API/component tests.
- **QA considerations:** participant/non-participant; cancel vs complete; repeated action; return state.
- **References:** UX Flow H; API Hit lifecycle.
- **Assumptions/open questions:** Cancellation notification outside WhatsApp is deferred.
- **Development status:** **Not Ready for Development** until lifecycle semantics are approved.

### TM-022 — Complete an accepted hit

- **User story:** As a participant, I want to mark a hit complete, so that my hit history reflects what happened.
- **Description:** Implement participant-authorized completion with explicit confirmation and optional lightweight outcome signal only if approved.
- **Acceptance criteria:**
  - An authorized participant can complete only a Hit in an approved completable state.
  - The confirmation distinguishes `Not yet` from `Yes, mark complete`.
  - Completion is idempotent; repeated completion returns the canonical Completed Hit.
  - Cancelled or already completed Hits return `409` without duplicate events.
  - No rating/review is required or introduced by this story.
- **Priority:** Must Have
- **Size:** S
- **Dependencies:** TM-020.
- **Technical tasks:** `POST /hits/{id}/complete`; state lock; client confirmation; optional event; API/component tests.
- **QA considerations:** state boundaries; participant authorization; duplicate completion; optional follow-up dismissal.
- **References:** UX Flow H; Product Brief — success/handoff measurement.
- **Assumptions/open questions:** Exact completion timing rule is open.
- **Development status:** **Not Ready for Development** until Hit lifecycle rules are approved.

## TM-E10 — WhatsApp Handoff

### TM-023 — Continue to WhatsApp after the accepted match state

- **User story:** As a matched player, I want to continue in WhatsApp, so that I can arrange the exact time and court.
- **Description:** Issue an authorized handoff URL only after the final accepted state; support web/mobile opening without storing messages.
- **Acceptance criteria:**
  - Before acceptance, the API does not return a handoff URL or contact data.
  - An authorized participant can call the handoff endpoint only for an eligible, non-cancelled accepted Match.
  - The response contains the approved channel and handoff URL, but no separate general phone field.
  - Mobile attempts the approved deep link; web attempts the approved WhatsApp Web/browser route.
  - The client clearly states it is leaving Tennis Meetup and arranging details in WhatsApp.
  - The handoff action is idempotent and does not expose the URL in logs or analytics.
- **Priority:** Must Have
- **Size:** L
- **Dependencies:** TM-018 or TM-019; contact consent/deep-link decisions; TM-003.
- **Technical tasks:** handoff endpoint; consent/state authorization; URL generation; web/mobile deep links; redacted event; integration/E2E tests.
- **QA considerations:** pre-acceptance denial; wrong participant; cancelled match; web/mobile; URL redaction; external app unavailable.
- **References:** UX Flow F; Architecture — WhatsApp; API `POST /matches/{id}/handoff`.
- **Assumptions/open questions:** Contact source, consent, URL format, expiry, and fallback are unresolved.
- **Development status:** **Not Ready for Development**.

## TM-E11 — Safety, Privacy & Abuse Prevention

### TM-024 — Enforce privacy-safe peer responses and contact gating

- **Type:** Technical story
- **Outcome:** API responses consistently protect exact location, contact data, and non-public profile fields.
- **Acceptance criteria:**
  - Peer-facing responses use `PlayerMatchView`/request projections, not full profile records.
  - Exact coordinates, home addresses, phone numbers, auth claims, and WhatsApp URLs are absent before and after responses unless explicitly authorized by the approved handoff contract.
  - Blocked users are excluded from discovery, interest, match review, and handoff where applicable.
  - Authorization tests cover every API that exposes another user's data.
  - Sensitive values are absent from logs, traces, analytics, and errors.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-006, TM-008, TM-018, TM-023.
- **Technical tasks:** response DTO/projection layer; authorization policies; redaction middleware; security tests; privacy review checklist.
- **QA considerations:** API payload inspection; cross-user access; logs/telemetry inspection; blocked-user cases.
- **References:** UX privacy notes; Architecture — Security/Privacy; Integration Design — visibility rules.
- **Assumptions/open questions:** Final visible fields and retention policy are open.
- **Development status:** **Not Ready for Development** until visibility/contact decisions are approved.

### TM-025 — Block and report a player

- **User story:** As a player, I want to block or report another player, so that I have a basic safety control when an interaction is unwanted.
- **Description:** Implement approved report/block actions from request, player, match, or hit context with restricted operational data.
- **Acceptance criteria:**
  - A user can block an eligible target and the target is no longer surfaced according to the final policy.
  - A user can submit a report with an approved reason and optional bounded detail.
  - Duplicate block/report actions are handled idempotently or with clear conflict behavior.
  - The user sees acknowledgement without a promise of a moderation outcome.
  - Report contents and target data are restricted from ordinary users and redacted from logs.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-006, TM-024; moderation policy.
- **Technical tasks:** block/report schemas/endpoints; client sheet; restricted storage; rate limits; API/component tests; operations handoff.
- **QA considerations:** target/self validation; blocked discovery; report failure/retry; authorization; sensitive data.
- **References:** UX S30; API Safety endpoints; Architecture — Safety.
- **Assumptions/open questions:** Moderation ownership, escalation, unblock, and retention are unresolved.
- **Development status:** **Not Ready for Development**.

### TM-026 — Apply rate limits and abuse-safe operational controls

- **Type:** Technical story
- **Outcome:** High-risk operations cannot be trivially spammed and sensitive operational events are observable without data leakage.
- **Acceptance criteria:**
  - Rate limits cover auth-related calls, request creation, interest, acceptance, reports, blocks, and handoff.
  - `429` responses use the standard error shape and `Retry-After` when available.
  - Rate-limit keys do not expose sensitive data in logs.
  - Limits are configurable per environment and documented for support.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-003, TM-004, TM-016, TM-023.
- **Technical tasks:** API/edge rate-limit middleware; configuration; abuse metrics; tests for threshold/retry behavior.
- **QA considerations:** burst limits; authenticated/anonymous distinction; false-positive recovery; privacy of keys.
- **References:** Architecture — Security; Integration Design — rate limits and errors.
- **Assumptions/open questions:** Exact thresholds and abuse policy require operational review.
- **Development status:** **Not Ready for Development** until final thresholds and operational ownership are agreed.

## TM-E12 — Release & Operational Readiness

### TM-027 — Configure staging/production deployment and secrets

- **Type:** Technical story
- **Outcome:** The approved stack can be deployed safely to local, staging, and production environments.
- **Acceptance criteria:**
  - Staging and production use separate auth/database/API/web configurations.
  - Secrets are supplied by managed runtime configuration and are absent from repository/mobile bundles.
  - Database migrations run through a reviewed deployment step.
  - Web/API health checks and rollback/forward-fix instructions are documented.
  - Mobile builds can be distributed through internal testing channels.
- **Priority:** Must Have
- **Size:** M
- **Dependencies:** TM-001, TM-002, TM-003.
- **Technical tasks:** provider projects; environment config; migration gates; GitHub Actions deploy jobs; EAS profiles; deployment docs.
- **QA considerations:** staging smoke deploy; wrong/missing secret; migration failure; health checks.
- **References:** Architecture — Environments and Delivery.
- **Assumptions/open questions:** Final vendors may be equivalent managed services.
- **Development status:** **Ready for Development**.

### TM-028 — Run cross-platform release hardening and MVP smoke suite

- **Type:** Technical story
- **Outcome:** The complete MVP loop is verified and supportable before release.
- **Acceptance criteria:**
  - Web and mobile smoke tests cover onboarding, profile, location denial/manual fallback, request publish, discovery, interest, acceptance, handoff boundary, cancel, and complete.
  - API contract, integration, concurrency, privacy, and redaction tests pass.
  - Release checks include empty, loading, validation, stale-state, offline, third-party failure, and expired-session states.
  - Accessibility checks cover keyboard, semantic labels, focus/error behavior, touch targets, and text scaling.
  - Monitoring alerts, runbook, backup status, and moderation owner are documented before release.
- **Priority:** Must Have
- **Size:** L
- **Dependencies:** All Must Have critical-path stories.
- **Technical tasks:** Playwright smoke suite; Maestro mobile suite; API/PostGIS integration suite; release checklist; runbook; accessibility audit; controlled-geography validation.
- **QA considerations:** QA Test Planner review required before execution; test data and environment isolation.
- **References:** Architecture — Testing/Observability; UX — accessibility and edge cases; Product Brief — success criteria.
- **Assumptions/open questions:** Numeric launch thresholds and launch geography are not specified.
- **Development status:** **Not Ready for Development** until QA scope, environment, and open product decisions are closed.

## 5. Technical/Foundation stories

The minimum foundation backlog is TM-001, TM-002, TM-003, and TM-027. No Kubernetes, event broker, distributed cache, search service, object storage, push platform, or microservice split is justified for MVP.

Foundation responsibilities are intentionally attached to vertical stories where possible:

- Auth provider integration and JWT validation: TM-004.
- Profile/request/match schemas and migrations: TM-007, TM-011, TM-018.
- PostGIS indexes and geospatial tests: TM-008, TM-014.
- OpenAPI contract and client types: relevant API tasks under each story.
- Correlation IDs, error model, logging, and monitoring: TM-003, TM-026, TM-027.
- E2E and release hardening: TM-028.

## 6. Dependency map and critical path

```text
Decision gate: auth/18+ + skill/UTR + location + courts + availability + acceptance + WhatsApp
        |
TM-001 Foundation ──┬── TM-002 Database ── TM-003 CI/observability
                     |
                     └── TM-004 Auth ── TM-005 Eligibility ── TM-006 Ownership
                                                   |
             ┌─────────────────────────────────────┴──────────────────────────────────┐
             TM-007 Profile ── TM-008 Location ── TM-009 Courts ── TM-010 Availability  |
                                                   |                                    |
                                                   └── TM-011 Create Request ── TM-012/13 |
                                                                                |
                                      TM-014 Discovery ── TM-016 Interest ── TM-017 Review
                                                                                |
                                             TM-018 Accept ── TM-019 Confirm (conditional)
                                                   |                     |
                                                   ├── TM-020/21/22 Hits  |
                                                   └── TM-023 WhatsApp ───┘
                                                                                |
                                  TM-024 Privacy ── TM-025 Safety ── TM-026 Abuse controls
                                                                                |
                                                    TM-027 Deploy ── TM-028 Release hardening
```

### Blockers

- Product decisions block TM-005, TM-007, TM-008, TM-009, TM-010, TM-013, TM-014, TM-017, TM-018, TM-019, TM-020-023, TM-024-025, and TM-028 as noted on each story.
- TM-001-003 can begin immediately.
- TM-027 can begin in parallel with feature work after TM-001-003.
- UI shell, API contract scaffolding, database migration tooling, and curated test fixtures can proceed in parallel with decision resolution, but feature behavior cannot be declared Ready until the relevant contract is approved.

### Recommended implementation order

1. Resolve the decision gate and assign owners.
2. Implement TM-001, TM-002, TM-003 in parallel/sequential foundation order.
3. Implement TM-004, TM-005, TM-006.
4. Implement TM-007, TM-008, TM-009, and TM-010; profile and location/court work can run in parallel after contracts.
5. Implement TM-011, then TM-012 and TM-013.
6. Implement TM-014, then TM-015 if time remains for the Should Have suggestion surface.
7. Implement TM-016, TM-017, TM-018; add TM-019 only if mutual confirmation is selected.
8. Implement TM-020, TM-021, and TM-022.
9. Implement TM-023 only after contact/consent and URL behavior are approved.
10. Complete TM-024, TM-025, TM-026, TM-027, and TM-028 as cross-cutting hardening.

## 7. Traceability

| Approved source requirement/flow | Backlog coverage |
|---|---|
| Adult account and 18+ gate | TM-004, TM-005, TM-006 |
| Profile, skill, optional UTR | TM-007 |
| Location, radius, privacy, permission fallback | TM-008, TM-024 |
| Preferred courts/clubs | TM-009 |
| Availability | TM-010 |
| Create/manage Looking for a Hit | TM-011, TM-012, TM-013 |
| Browse nearby and proactive suggestions | TM-014, TM-015 |
| Express/review/accept interest | TM-016, TM-017, TM-018, TM-019 |
| Upcoming/active/cancel/complete hits | TM-020, TM-021, TM-022 |
| WhatsApp handoff | TM-023, TM-024 |
| Authorization/security/privacy | TM-003, TM-006, TM-024, TM-026 |
| Reliability/observability/testing/deployment | TM-002, TM-003, TM-026, TM-027, TM-028 |

## 8. Definition of Ready

A story is Ready when:

- The user/business outcome and scope are clear.
- The approved UX flow exists where UI behavior is involved.
- Acceptance criteria are observable and cover relevant permission, error, empty, privacy, and state cases.
- The relevant API contract and data ownership are known.
- Dependencies are named and available.
- Open questions that would materially change behavior are resolved or explicitly removed from the release.
- Test data, environment, and integration boundaries are understood.

Not Ready stories are listed below with their specific gaps; they must not be implemented by silently selecting a product rule.

## 9. Definition of Done

A story is Done when:

- Implementation is complete, reviewed, and merged.
- Acceptance criteria pass on the relevant web/mobile/API surfaces.
- Unit, component, API, integration, or E2E tests are added at the appropriate level.
- Authorization, privacy, accessibility, and sensitive-data handling are addressed.
- Error handling, idempotency, logging, and monitoring are included where relevant.
- API/OpenAPI and user-facing documentation are updated when the contract changes.
- The story is verified in the required local/staging environment.

## 10. QA readiness review

Before coding, the QA Test Planner should review:

| Stories | QA review focus |
|---|---|
| TM-004-TM-006 | Provider behavior, token expiry, 18+ bypass, ownership and horizontal authorization. |
| TM-007-TM-010 | Skill/UTR validation, permission states, privacy, time zones, court coverage, accessibility. |
| TM-011-TM-015 | Request lifecycle, expiry, PostGIS boundaries, empty/invalid filters, deterministic ranking. |
| TM-016-TM-019 | Duplicate interest, state transitions, concurrent acceptance, other-interest outcomes, mutual branch. |
| TM-020-TM-023 | Hit status semantics, cancellation/completion conflicts, handoff privacy and unavailable paths. |
| TM-024-TM-026 | Response projections, block/report effects, rate-limit behavior, sensitive-data redaction. |
| TM-027-TM-028 | Environment separation, migrations, monitoring, release smoke paths, cross-platform accessibility. |

## 11. Stories Not Ready

| Story | Missing decision/action |
|---|---|
| TM-009 | Assign curated court-data ownership, coverage, IDs, and update process. |
| TM-010 | Approve availability windows, time zones, expiry, and stale behavior. |
| TM-013 | Approve request expiry and terminal-state behavior. |
| TM-014 | Approve matching thresholds, filter semantics, and relevance ordering. |
| TM-017 | Approve peer-visible fields and moderation effects. |
| TM-018 | Choose one-sided vs mutual acceptance and other-interest handling. |
| TM-019 | Only valid if mutual confirmation is selected. |
| TM-020-TM-022 | Define Upcoming/Active/Completed/Cancelled Hit semantics. |
| TM-023 | Approve contact source, consent, URL/deep-link, fallback, and expiry. |
| TM-024-TM-025 | Approve visibility, report/block moderation, retention, and escalation. |
| TM-028 | Confirm QA scope, launch geography, and numeric release thresholds. |

## 12. Deferred / post-MVP backlog

These items are deliberately not part of Tennis Meetup MVP v1:

- Multi-sport selector and sport-specific experiences.
- In-app chat or WhatsApp message synchronization.
- Push/email recommendation campaigns and notification preferences.
- Official UTR integration or verified ratings.
- Maps/geocoding provider, live court inventory, booking, payments, or club marketplace.
- Recurring availability, calendar sync, reminders, and automated scheduling.
- Groups, doubles, leagues, ladders, tournaments, events, ratings, reviews, reputation, badges, and social feeds.
- Advanced recommendation/ML ranking, search infrastructure, queues, caches, workers, or microservices without measured need.

## 13. Risks

- **Decision latency:** many core stories are Not Ready because acceptance, contact consent, location, and matching rules materially change contracts.
- **Marketplace liquidity:** technically correct search can still return no credible local player.
- **Privacy/safety:** exact location or contact leakage would be a high-severity failure.
- **External handoff:** WhatsApp limits observability and recovery and may fail differently on web/mobile.
- **Cross-platform breadth:** web, iOS, and Android increase QA and release effort.
- **Data quality:** self-reported skill, availability freshness, and curated court coverage may reduce match quality.
- **Scope pressure:** chat, maps, notifications, booking, and multi-sport features could delay the core loop.

## 14. First implementation handoff

The first stories for Software Developer/Codex are:

1. **TM-001 — Initialize the TypeScript monorepo.** It creates the safe workspace boundary and lets all later work share tooling.
2. **TM-002 — Establish PostgreSQL/PostGIS migrations and test database.** It validates the approved persistence/geospatial foundation before feature schemas grow.
3. **TM-003 — Add CI, API health, correlation IDs, and safe logging baseline.** It makes every subsequent change testable and diagnosable.
4. **TM-004 — Register/sign in and maintain authenticated sessions.** Supabase email/password is confirmed; authentication is the prerequisite for all protected user work.
5. **TM-007 — Complete and edit the matching profile using the approved skill/UTR rules.** It is the smallest meaningful vertical slice that supplies inputs to location, requests, and matching.

TM-007's listed product decisions are resolved and its implementation can proceed. Matching compatibility remains a separate TM-014 decision.
