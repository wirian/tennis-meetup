# Tennis Meetup MVP API & Integration Design v1

**Status:** Approved API/integration baseline
**Scope:** API and external integration design only; no application code is included.
**Sources:** [Product Brief v1](../product/product-brief.md), [UX Design v1](../ux/user-flows.md), [Technical Architecture v1](../architecture/architecture.md)
**Machine-readable contract:** [openapi.yaml](./openapi.yaml)

## 1. Integration overview

The web and mobile clients call one TypeScript/Fastify modular-monolith API over HTTPS. The API validates managed-auth tokens, owns all authorization and lifecycle rules, and persists transactional data in PostgreSQL/PostGIS.

MVP external boundaries are deliberately small:

- **Managed authentication:** registration, login, sessions, and recovery. The API validates provider JWTs.
- **OS location services:** mobile permission and approximate location only; manual area entry remains available.
- **Curated court data:** API-owned records loaded by reviewed seed/import operations.
- **WhatsApp:** authorized deep-link/web handoff after the accepted match state. No messages, webhooks, or WhatsApp Business API.
- **Monitoring:** structured, redacted logs and error/performance monitoring.

There are no runtime map/UTR provider calls, push-notification APIs, queues, brokers, or direct client-to-database access in MVP.

```mermaid
flowchart LR
    Web["Web client"] -->|"HTTPS /api/v1"| API["MVP API"]
    Mobile["iOS + Android"] -->|"HTTPS /api/v1"| API
    Web --> Auth["Managed auth"]
    Mobile --> Auth
    API -->|"verify JWT"| Auth
    API --> DB["PostgreSQL + PostGIS"]
    Mobile --> Location["OS location"]
    API --> Courts["Curated courts"]
    Web --> WhatsApp["WhatsApp Web/deep link"]
    Mobile --> WhatsApp
    API --> Monitor["Logs/monitoring"]
```

## 2. API conventions

- Base path: `/api/v1`; breaking changes require a new version.
- REST/JSON with `camelCase` fields and `SCREAMING_SNAKE_CASE` enum values.
- Opaque, server-generated IDs such as `usr_`, `hr_`, `int_`, `mat_`, `hit_`, `crt_`, and `area_`.
- RFC 3339 timestamps with explicit offsets; persist instants in UTC and include IANA time zones on availability windows.
- Cursor pagination: `cursor`, `limit` (default 20, maximum 50), and `{ items, nextCursor }` responses.
- Discovery filters: `view=nearby|suggested`, `areaId`, `radiusKm`, `skillLevel`, availability range, `courtId`, and `sort=relevance|distance|soonest`.
- Raw latitude/longitude are not accepted in public query parameters or returned to other players.
- `X-Correlation-Id` is accepted or generated and returned. Important writes require `Idempotency-Key`.
- Success: `200` read/action, `201` create, `204` no body. Errors: `400`, `401`, `403`, `404`, `409`, `429`, `500`, `503`.
- Errors use `application/problem+json` with `type`, `title`, `status`, `code`, `message`, optional `fieldErrors`, and `correlationId`.

Example:

```json
{
  "type": "https://api.tennis-meetup.example/problems/validation-error",
  "title": "Validation failed",
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "Check the highlighted fields.",
  "fieldErrors": [
    {
      "field": "availabilityWindows[0].end",
      "code": "END_BEFORE_START",
      "message": "End time must be after start time."
    }
  ],
  "correlationId": "corr_01J123ABC"
}
```

## 3. Authentication and authorization

- The managed auth provider owns account creation, login, refresh, and recovery.
- Clients send short-lived bearer access tokens over HTTPS; web uses secure sessions and mobile uses platform-secure storage.
- The API validates JWT issuer, audience, signature, expiry, and subject, then resolves the internal User.
- The API, not the UI, enforces 18+ eligibility, ownership, relationship access, block rules, and handoff eligibility.
- Users can edit only their own profile, preferences, requests, interests, and hits.
- A request owner can review interests for that request; interested players see only approved pre-acceptance fields.
- Match participants see only approved post-acceptance fields. Contact details are never exposed before the final accepted state.
- Admin/moderation APIs are private, role-restricted, and audited; they are not part of the public client contract.

`POST /api/v1/me/eligibility` is provisional until the 18+ policy is finalized. Its current proposal is `{ "adultConfirmed": true, "method": "SELF_ATTESTATION" }`; an under-18 user receives `403 AGE_RESTRICTED`.

## 4. MVP endpoint catalogue

| Method and path | Purpose | Authorization | Request / response | Idempotency |
|---|---|---|---|---|
| `GET /me` | Current account and eligibility. | Authenticated user. | None / `UserAccount`. | No. |
| `POST /me/eligibility` | Record adult eligibility. | Current user. | `EligibilityInput` / `Eligibility`. | Required. |
| `GET /me/profile` | Read profile. | Current user. | None / `PlayerProfile`. | No. |
| `PUT /me/profile` | Replace profile. | Current user. | `PlayerProfileInput` / `PlayerProfile`. | Optional. |
| `PUT /me/profile/location` | Replace area and radius. | Current user. | `LocationPreferenceInput` / preference. | Optional. |
| `PUT /me/profile/availability` | Replace profile windows. | Current user. | `AvailabilityInput` / windows. | Optional. |
| `GET /locations/areas` | Search manual-entry areas. | Authenticated; no peer data. | `query`, cursor, limit / `AreaPage`. | No. |
| `GET /courts` | List curated courts/clubs. | Authenticated. | area/query, cursor, limit / `CourtPage`. | No. |
| `GET /courts/{courtId}` | Read curated court. | Authenticated. | Path ID / `Court`. | No. |
| `POST /hit-requests` | Create and publish `OPEN` request. | Eligible current user. | `HitRequestInput` / `201 HitRequest`. | Required. |
| `GET /hit-requests` | Nearby or in-product suggestions. | Eligible current user. | View, filters, cursor, sort / `HitRequestPage`. | No. |
| `GET /me/hit-requests` | Own request list. | Current user. | Status, cursor, limit / page. | No. |
| `GET /hit-requests/{requestId}` | Read visible request. | Eligible and visible user. | Path ID / `HitRequest`. | No. |
| `PATCH /hit-requests/{requestId}` | Edit open/paused request. | Request owner. | Partial input / request. | Optional. |
| `POST /hit-requests/{requestId}/pause` | Pause request. | Request owner. | None / request. | Required. |
| `POST /hit-requests/{requestId}/resume` | Resume request. | Request owner. | None / request. | Required. |
| `POST /hit-requests/{requestId}/cancel` | Cancel request. | Request owner. | None / request. | Required. |
| `POST /hit-requests/{requestId}/interests` | Express interest. | Eligible non-owner; request open. | Empty body / `201 Interest`. | Required. |
| `GET /hit-requests/{requestId}/interests` | Review interested players. | Request owner. | Status, cursor, limit / `InterestPage`. | No. |
| `GET /me/interests` | Own interests. | Current user. | Status, cursor, limit / page. | No. |
| `POST /hit-requests/{requestId}/interests/{interestId}/accept` | Accept player and create Match/Hit. | Request owner; active interest. | None / `201 Match`. | Required. |
| `POST /hit-requests/{requestId}/interests/{interestId}/decline` | Decline interest. | Request owner. | None / `Interest`. | Required. |
| `GET /me/matches` | Own matches. | Participant. | Status, cursor, limit / `MatchPage`. | No. |
| `GET /matches/{matchId}` | Match detail. | Participant. | Path ID / `Match`. | No. |
| `POST /matches/{matchId}/confirm` | Mutual confirmation branch. | Invited participant. | None / `Match`. | Required; conditional. |
| `POST /matches/{matchId}/handoff` | Issue WhatsApp link. | Participant; accepted state. | Optional platform / `Handoff`. | Required. |
| `GET /me/hits` | Own hits. | Participant. | Status, cursor, limit / `HitPage`. | No. |
| `GET /hits/{hitId}` | Hit detail. | Participant. | Path ID / `Hit`. | No. |
| `POST /hits/{hitId}/cancel` | Cancel hit. | Participant; cancellable state. | None / `Hit`. | Required. |
| `POST /hits/{hitId}/complete` | Complete hit. | Participant; completable state. | Optional `{ played: true }` / `Hit`. | Required. |
| `POST /blocks` | Block user. | Current user as blocker. | Target user ID / `Block`. | Required. |
| `DELETE /blocks/{userId}` | Remove block. | Current user as blocker. | Path ID / `204`. | Conditional. |
| `POST /reports` | Report user/interaction. | Current user. | `ReportInput` / receipt. | Required. |

With the exception of optional interest withdrawal and private moderation operations, this catalogue is represented in [openapi.yaml](./openapi.yaml).

## 5. Core contracts

### Player profile

```json
{
  "displayName": "Alex",
  "skill": {
    "scale": "SELF_REPORTED_V1",
    "value": "INTERMEDIATE"
  },
  "utr": 4.2,
  "location": {
    "areaId": "area_central-auckland",
    "radiusKm": 15
  },
  "availabilityWindows": [
    {
      "start": "2026-08-20T10:00:00+12:00",
      "end": "2026-08-20T12:00:00+12:00",
      "timeZone": "Pacific/Auckland"
    }
  ],
  "preferredCourtIds": ["crt_auckland_central_01"]
}
```

`displayName`, skill, location preference, and availability are required for an active request. UTR is optional and unverified. Profile photo, biography, ratings, singles/doubles preference, and social fields are not MVP contract fields.

### Data mapping

| Source | API/data field | Transform and privacy rule |
|---|---|---|
| Auth subject | `User.externalSubject` | Validate JWT; map to internal opaque `usr_` ID. Never expose provider claims. |
| Mobile location | `LocationPreference.areaId` / coarse point | Convert to approved area/approximation; discard raw coordinates by default. |
| Profile inputs | Request criteria snapshot | Copy approved skill, UTR, area/radius, availability, and courts at publish so later profile edits do not silently mutate a live request. |
| Court seed/import | `Court` | Normalize to internal ID/name/club/area/active record; do not leak provider IDs. |
| WhatsApp contact | `Handoff.handoffUrl` | Return only after authorization; do not return a general phone field or log the URL. |
| WhatsApp conversation | None | Intentional exclusion; no messages/webhooks are consumed or stored. |

### Nearby search

`GET /hit-requests` uses the saved profile context unless filters override it within configured bounds. The API filters active/non-expired requests by skill compatibility, availability overlap, PostGIS radius, court preference, blocks, self-request, and duplicate resolved interest. It returns `matchReasons` and a distance band, never exact peer coordinates.

`view=nearby` and `view=suggested` share one deterministic matching module. Suggested results are in-product only in MVP; no ML or notification worker is implied.

### Request, interest, match, and hit states

```mermaid
stateDiagram-v2
    [*] --> OPEN: create/publish
    OPEN --> PAUSED: owner pauses
    PAUSED --> OPEN: owner resumes
    OPEN --> MATCHED: accepted state completes
    OPEN --> CANCELLED: owner cancels
    OPEN --> EXPIRED: availability expires
    PAUSED --> CANCELLED: owner cancels
    PAUSED --> EXPIRED: expiry reached
    MATCHED --> CANCELLED: policy permits request cancellation
```

- `HitRequest`: `OPEN`, `PAUSED`, `MATCHED`, `CANCELLED`, `EXPIRED`.
- `Interest`: `ACTIVE`, `ACCEPTED`, `DECLINED`, `EXPIRED`; withdrawal is conditional and not baseline.
- `Match`: `AWAITING_CONFIRMATION`, `CONFIRMED`, `CANCELLED`.
- `Hit`: `AWAITING_CONFIRMATION`, `UPCOMING`, `ACTIVE`, `COMPLETED`, `CANCELLED`.
- `COMPLETED` belongs to `Hit`, not `HitRequest`.
- One active accepted player per request is the MVP assumption; doubles/multiple acceptance is deferred.

Acceptance locks the request row, rechecks ownership/state/eligibility/blocks, creates Match and Hit atomically, updates interests, and returns `409` to a losing concurrent action. The proposed default is request-owner acceptance; the mutual-confirmation endpoint is conditional.

## 6. External integrations

### Authentication

Managed OIDC/auth is required. Provider details stay behind an adapter; the API validates issuer, audience, signature, expiry, and subject. Provider failure causes protected calls to fail closed with `503`.

### Location and courts

Mobile may use OS location permission. Denial or unavailability falls back to manual `areaId`. Courts and areas are API-owned curated data, loaded by reviewed imports. No live places provider or booking API is required.

### WhatsApp

`POST /matches/{matchId}/handoff` is available only to a participant after the final accepted state and contact-consent rule. It returns an approved/short-lived `handoffUrl` without a separate phone field and records a redacted handoff event. Mobile opens the deep link; web opens WhatsApp Web/browser fallback. A failed open is a client/dependency error; Tennis Meetup does not claim delivery or read status.

### UTR

MVP stores an optional user-entered unverified numeric value. No official UTR API is assumed. A future provider requires separate research into access, licensing, identity matching, freshness, rate limits, and failure behavior.

## 7. Reliability, security, and observability

- Use database transactions for publish, interest, acceptance, cancellation, and completion.
- Require idempotency keys for important writes and reconcile state after timeouts before retrying.
- Retry only transient network/`429`/selected `5xx` failures with bounded backoff; never blindly retry writes.
- Use `409` for duplicate/stale/state conflicts and return the canonical current state where safe.
- Fail closed when auth or the database is unavailable; preserve client form drafts where supported.
- Enforce TLS, secure sessions, token validation, ownership checks, allowlisted CORS, input/body limits, parameterized queries, secrets management, and rate limits.
- Do not log tokens, phone/contact data, WhatsApp URLs or messages, exact coordinates, or raw provider payloads.
- Emit structured logs and metrics for route latency/errors, auth/eligibility failures, search latency/empty results, conflict/idempotency outcomes, lifecycle failures, handoff outcomes, and court imports.
- Propagate `X-Correlation-Id`; use Sentry or equivalent for grouped client/API errors and alert on sustained 5xx, latency, database, migration, auth, and handoff failures.

## 8. Sequence flows

### Create a Hit Request

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant D as Database
    C->>A: POST /hit-requests + token + idempotency key
    A->>A: Authenticate, check eligibility, validate
    A->>D: Transaction: insert OPEN request snapshot
    D-->>A: Created request
    A-->>C: 201 HitRequest
```

### Express Interest

```mermaid
sequenceDiagram
    participant P as Interested player
    participant A as API
    participant D as Database
    P->>A: POST /hit-requests/{id}/interests
    A->>A: Check eligibility, visibility, owner != caller
    A->>D: Insert/reconcile unique interest
    D-->>A: ACTIVE interest
    A-->>P: 201 Interest
```

### Accept Player / Confirm Match

```mermaid
sequenceDiagram
    participant O as Request owner
    participant A as API
    participant D as Database
    O->>A: POST .../interests/{interestId}/accept
    A->>D: Lock request; recheck state
    A->>D: Create Match + Hit; update interests
    D-->>A: CONFIRMED or AWAITING_CONFIRMATION
    A-->>O: Match/Hit
```

### WhatsApp Handoff

```mermaid
sequenceDiagram
    participant P as Matched player
    participant C as Client
    participant A as API
    participant W as WhatsApp
    P->>C: Continue in WhatsApp
    C->>A: POST /matches/{id}/handoff
    A->>A: Authorize participant and accepted state
    A-->>C: 200 Handoff URL
    C->>W: Open deep link or web route
    W-->>C: Opened, unavailable, or cancelled
```

## 9. Test and implementation gates

The later QA/backlog phases should cover:

- happy paths from onboarding through handoff, cancellation, and completion;
- invalid fields, time-zone/window boundaries, court IDs, skill/UTR, and radius limits;
- expired/underage users, invalid tokens, ownership violations, blocked users, and pre-acceptance privacy;
- duplicate writes, idempotency-key reuse, acceptance races, cancel/accept races, and terminal-state retries;
- PostGIS radius, availability overlap, skill compatibility, sorting, cursor pagination, empty results, and stale requests;
- auth/database/court import/WhatsApp failure, `429`, timeout, and unknown write outcome;
- OpenAPI schema compatibility, correlation IDs, rate limits, and sensitive-data redaction.

Before backlog planning and implementation, resolve:

1. 18+ verification and authentication methods.
2. Skill scale, UTR validation, and matching thresholds.
3. Location precision, area source, radius units/limits, and retention.
4. Court data ownership, IDs, coverage, and updates.
5. Availability windows, expiry, time zones, and Upcoming/Active semantics.
6. One-sided versus mutual acceptance and treatment of other interests.
7. WhatsApp contact source, consent, URL/deep-link format, fallback, and expiry.
8. Moderation/report/block operations and retention.
9. Proactive suggestion channel and notification permission.

## 10. Decision register

### Confirmed Requirements

- REST/JSON API for web and mobile under `/api/v1`.
- Server-side authentication, authorization, ownership, eligibility, privacy, matching, and lifecycle enforcement.
- MVP resources for profile, location, availability, courts, hit requests, interests, matches, hits, and safety boundaries.
- Approximate location and PostGIS-backed nearby discovery.
- WhatsApp handoff only after the accepted match state; no message integration.
- No runtime map/UTR provider dependency, push notifications, queues, brokers, or direct database access.

### Integration Decisions

- Opaque IDs, RFC3339/UTC time handling, cursor pagination, explicit state-transition endpoints, and Problem Details-style errors.
- Idempotency keys plus PostgreSQL transaction/row-lock protection for important writes.
- `HitRequest` completion is represented by `Hit`, not a completed request state.
- Curated internal court catalog and deterministic synchronous matching.
- Redacted correlation-aware observability.

### Recommendations

- Default to request-owner acceptance; retain mutual confirmation as a conditional contract until product sign-off.
- Snapshot request matching criteria at publish time.
- Return match reasons rather than opaque scores.
- Use controlled/short-lived handoff URLs and never expose contact as a general profile field.

### Assumptions

- One active accepted player per request in MVP.
- Exact scheduling and conversation occur in WhatsApp.
- Manual area entry and curated courts are sufficient for the first launch.
- Profile photo, biography, ratings, and interest withdrawal are outside the baseline contract.

### Open Questions

The unresolved items above are contract decisions, not implementation details. They must be recorded in backlog work before API implementation begins.
