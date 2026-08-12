# Tennis Meetup MVP Technical Architecture v1

**Status:** Approved technical baseline
**Repository:** `wirian/tennis-meetup`
**Source documents:** [Product Brief v1](../product/product-brief.md), [UX Design v1](../ux/user-flows.md)

## 1. Summary and scope

Tennis Meetup MVP uses a small TypeScript monorepo with separate web and mobile clients, one modular-monolith API, and managed PostgreSQL with PostGIS. The API is the only application boundary to the database and owns authorization, privacy, matching, and lifecycle state transitions.

The architecture supports:

- Web, iOS, and Android.
- 18+ player accounts and profiles.
- Skill/optional UTR, approximate location, travel radius, availability, and preferred clubs/courts.
- Looking for a Hit requests, nearby discovery, interest, acceptance, match confirmation, cancellation, and completion.
- WhatsApp handoff after the approved match state.

The MVP excludes in-app chat, payments, court booking, leagues, tournaments, multi-sport UI, official UTR verification, map marketplace functionality, push-notification infrastructure, microservices, queues, and distributed caching.

## 2. Approved architecture baseline

```mermaid
flowchart LR
    subgraph Clients["Client surfaces"]
        Web["Web app\nNext.js"]
        Mobile["iOS + Android\nExpo React Native"]
    end

    subgraph Hosting["Application hosting"]
        WebHost["Web hosting / CDN"]
        API["TypeScript API\nmodular monolith"]
    end

    subgraph Managed["Managed data and identity"]
        Auth["Managed auth provider"]
        DB["PostgreSQL + PostGIS"]
    end

    subgraph External["External boundaries"]
        WhatsApp["WhatsApp handoff"]
        Location["OS location services"]
        Courts["Curated court data"]
        Monitor["Logs and error monitoring"]
    end

    Web --> WebHost
    Web -->|"HTTPS + token"| API
    Mobile -->|"HTTPS + token"| API
    Web --> Auth
    Mobile --> Auth
    API --> Auth
    API --> DB
    API --> Courts
    Mobile --> Location
    Web -->|"approved deep link"| WhatsApp
    Mobile -->|"approved deep link"| WhatsApp
    API --> Monitor
    Web --> Monitor
    Mobile --> Monitor
```

Clients never connect directly to PostgreSQL. The API is the trust boundary for resource ownership, visibility, match state, contact exposure, and safety controls.

## 3. Technology stack

| Area | Approved baseline | Reason and trade-off |
|---|---|---|
| Web | Next.js + TypeScript | Responsive web routing and deployment with shared TypeScript. A Vite React app remains a viable alternative if server rendering is unnecessary. |
| Mobile | Expo React Native + TypeScript | Shared iOS/Android implementation with native permissions and deep links. Native apps or Flutter would increase platform/ecosystem divergence. |
| API | Node.js + TypeScript, Fastify, Zod, modular monolith | Low ceremony, typed validation, shared language, and clear domain modules. NestJS or .NET are viable but add a different framework/runtime. |
| Database | Managed PostgreSQL + PostGIS | Relational transactions plus first-class nearby queries. A document database or plain lat/lon calculations are less suitable for this core domain. |
| Authentication | Supabase Auth with email/password, verification, and recovery | Avoids custom password/session/recovery security work. Phone and social sign-in are deferred; provider details remain behind adapters. |
| Hosting | Vercel or equivalent for web; Render or equivalent managed PaaS for API; managed Postgres/Auth | Low operations overhead and GitHub-connected deploys. Cloud Run/Cloud SQL is a later alternative if scale or cloud standardization requires it. |
| Mobile delivery | Expo EAS, TestFlight, and Google Play internal testing | Repeatable iOS/Android builds and staged release control. |
| Court data | Curated court/club seed data | No map marketplace or live booking integration in MVP. A map/geocoding provider is a later adapter. |
| WhatsApp | Approved deep link or web handoff only | No WhatsApp message storage or Business API in MVP. |
| Push notifications | Deferred | Start with in-product suggestions; add APNs/FCM or Expo Notifications only after channel and frequency are approved. |
| Object storage | Not required | The MVP does not require profile photos or file uploads. |
| CI/CD | GitHub Actions | Fits the GitHub repository and supports checks, staging, and release workflows. |
| Testing | Vitest, React Testing Library, Playwright, Maestro | Covers domain/client behavior, web journeys, and mobile flows without maintaining multiple full E2E stacks. |
| Monitoring | Structured logs plus Sentry or equivalent | Low operational overhead with error grouping across web, mobile, and API. |

## 4. Components and responsibilities

### Web app

Renders the responsive UX, manages accessible forms and client state, uses the auth session, calls the API, and opens the approved WhatsApp web/deep link. It does not decide matching, grant visibility, or perform authoritative state changes.

### Mobile app

Renders the shared MVP flow, manages OS location permission, stores session material using platform-secure mechanisms, preserves safe form drafts where supported, and opens WhatsApp through native deep links. Platform-specific code is limited to native permissions, storage, deep links, and later push behavior.

### API modular monolith

The API contains these modules:

- Identity and access.
- Player profiles, skill/UTR, location, availability, and preferred courts.
- Curated court/club catalog.
- Hit requests and lifecycle.
- Deterministic discovery and matching.
- Interests, matches, and hits.
- Safety reports and blocks.
- WhatsApp handoff eligibility and redacted handoff events.
- Health, audit events, and observability.

Modules share one deployment and database initially. They must have clear ownership and domain interfaces so a later workload can be extracted without changing client contracts.

### PostgreSQL/PostGIS

Stores transactional domain state, constraints, migrations, curated places, and privacy-preserving player location preferences. Use managed backups and point-in-time recovery where available.

## 5. Repository structure

Use a monorepo. Share API contracts, validation, pure domain rules, and test fixtures; keep web and mobile UI platform-specific.

```text
tennis-meetup/
├── apps/
│   ├── web/
│   └── mobile/
├── services/
│   └── api/
├── packages/
│   ├── domain/
│   ├── api-contract/
│   ├── validation/
│   ├── config/
│   └── test-utils/
├── data/
│   └── courts/
├── docs/
│   ├── product/
│   ├── ux/
│   ├── architecture/
│   │   └── adr/
│   ├── api/
│   └── qa/
├── scripts/
├── .github/workflows/
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

This structure is the target implementation structure; this architecture document does not create the application files.

## 6. Domain model and core flow

### MVP entities

- **User:** application identity linked to the external auth subject.
- **Eligibility audit event:** Immutable `ELIGIBLE` or `RESTRICTED` self-attestation with method and timestamp; no date of birth or identity document.
- **PlayerProfile:** display name and matching preferences.
- **SkillProfile:** required `SELF_REPORTED_V1` value (`BEGINNER`, `DEVELOPING`, `INTERMEDIATE`, or `ADVANCED`) and optional self-reported, unverified UTR stored as a two-decimal number from 1.00 through 16.50.
- **LocationPreference:** approximate origin/area and travel radius.
- **AvailabilityWindow:** time window the player can play.
- **ClubCourt:** curated court/club and approximate coordinates.
- **HitRequest:** published need with matching criteria and lifecycle.
- **Interest:** one player's expression of interest in a request.
- **Match:** accepted relationship between players and a request.
- **Hit:** lifecycle record attached to a Match; supports cancellation and completion.
- **SafetyReport / Block:** restricted safety controls.

Future entities such as Sport, Booking, Payment, Message, Notification, League, Rating, and Tournament are not part of MVP.

### Core data flow

1. Auth provider creates a session; the API maps the external subject to User.
2. The eligible user completes PlayerProfile and matching preferences.
3. The API creates a HitRequest, preferably with a snapshot of the request's matching inputs so later profile edits do not silently change a live request.
4. Discovery filters active requests by skill compatibility, availability overlap, PostGIS radius, preferred places, visibility, and blocks.
5. Interest is written idempotently. The request owner reviews the interested player.
6. The approved acceptance state creates Match and Hit records in a transaction.
7. The API exposes the WhatsApp handoff only after that state and records a redacted handoff event.
8. Hit cancellation and completion are server-validated lifecycle transitions.

## 7. Location and geospatial design

PostGIS is justified because nearby requests and nearby clubs/courts are core product behavior. TM-008 approves this location baseline:

- The initial geography is Melbourne, Australia, with a curated suburb-level pilot catalogue: Melbourne CBD, Albert Park, Carlton, Richmond, South Yarra, Toorak, Kooyong, Hawthorn, Kew, Brunswick, Essendon, and Brighton.
- `areas` owns stable `area_` IDs, public labels, a shared coarse centroid, a coarse resolution-coverage geometry, active state, and private source metadata. GiST indexes support coverage resolution and later distance queries.
- The seed geometry is derived offline from the Victorian Government's [Vicmap Admin locality boundaries](https://discover.data.vic.gov.au/dataset/vicmap-admin-rest-api). There is no runtime map/geocoding dependency.
- Web and mobile show a permission explainer before requesting device location. `POST /locations/resolve` uses coordinates only to choose an approved area; raw coordinates are never persisted, returned, or written to application logs.
- Denied, restricted, unavailable, failed, and outside-pilot outcomes always retain the manual `GET /locations/areas` path.
- `player_location_preferences` stores only one `areaId` and one approved radius per profile. Radius is measured in kilometres and is limited to 5, 10, 15, 25, or 50 km, with 15 km as the initial default.
- The preference is retained until changed and is cascade-deleted with the profile. No coordinate or location-preference history is retained in MVP.
- Own-profile responses include the area label and radius. Peer responses never include raw coordinates, exact home location, catalogue geometry, or source identifiers.

TM-014 will define the exact `ST_DWithin` discovery thresholds, distance bands, filters, and ordering. Store curated court/club coordinates separately under TM-009. A map SDK remains outside MVP.

## 8. Authentication, authorization, security, and privacy

- Use managed OIDC authentication for registration, login, session refresh, and recovery.
- Web uses secure provider sessions; mobile uses provider sessions and platform-secure storage.
- The API verifies token issuer, audience, signature, expiry, and subject.
- The API separately enforces User status, 18+ eligibility, ownership, and relationship-based access.
- Users can edit only their own profiles, requests, interests, and hits; request owners can review interests for their own requests.
- ID-scoped owner/participant failures use a privacy-preserving not-found response; visible-but-forbidden actions use a safe forbidden response. Authorization denials are audited without logging target resource or related-user identifiers.
- Contact details are never returned before the approved acceptance state.
- Store approximate location, not exact home coordinates, and do not log coordinates or WhatsApp values.
- Keep phone/contact details, tokens, and message content out of logs, analytics, URLs, and error traces.
- Store secrets only in managed environment configuration; use HTTPS, parameterized queries, restricted CORS, security headers, and request-size limits.
- Rate-limit sign-in-related actions, request creation, interest, acceptance, handoff, reports, and blocks.
- Maintain restricted, auditable safety-report and admin/support access.
- Define deletion, retention, export, and moderation operating rules before production launch.

## 9. API boundaries and integrations

The later API design phase should define OpenAPI schemas, pagination, errors, idempotency, and authorization for:

- authentication/current user and eligibility;
- player profile, skill/UTR, location, and availability;
- clubs/courts;
- hit requests and discovery/suggestions;
- interests;
- matches and hits;
- WhatsApp handoff;
- safety reports and blocks;
- health and telemetry.

Important rules:

- Clients never write arbitrary lifecycle status.
- Use cursor pagination for requests, interests, and hits.
- Support idempotency keys for publish, interest, accept/confirm, cancel, complete, and handoff-event actions.
- Return explicit status and allowed actions rather than making clients infer state.
- Use consistent user-safe errors with correlation IDs.

### Integration boundaries

| Integration | MVP treatment |
|---|---|
| Authentication | Required managed provider; provider specifics remain behind an adapter. |
| OS location | Required on mobile when selected; manual area fallback always remains available. |
| Court data | Curated seed/import process; no booking or live inventory. |
| WhatsApp | Deep link/web handoff only; no message API or conversation storage. |
| UTR | Optional self-reported value from 1.00 through 16.50 with at most two decimal places; official lookup and verification are deferred. |
| Maps/geocoding | Deferred unless manual area search cannot be supported by curated data. |
| Push/email | Deferred until proactive channel, frequency, and consent are approved. |
| Monitoring | Required with redaction and retention controls. |

## 10. Reliability, deployment, observability, and testing

### Reliability

- Use database transactions for publish, interest, acceptance, cancellation, and completion.
- Fail closed for state-changing operations when the database is unavailable.
- On a timeout, reconcile resource status before allowing a duplicate action.
- Preserve safe form drafts during mobile/network interruption where supported.
- Distinguish validation, empty result, stale conflict, permission denial, temporary failure, and unknown outcome.
- Use managed database backups and point-in-time recovery where available.
- Do not add a queue or cache for MVP; add asynchronous workers only for a measured need such as notifications or large imports.

### Environments and delivery

- **Local:** Docker Postgres/PostGIS, seeded courts, development auth, and environment templates without real secrets.
- **Staging:** Separate auth/database/API/web environments and internal mobile builds.
- **Production:** Managed web hosting/CDN, managed API service, managed Postgres/PostGIS, production auth, and staged mobile store releases.
- **CI/CD:** GitHub Actions for format, lint, typecheck, unit/component tests, API contract checks, migration checks, security scans, and release smoke tests. Database migrations are versioned and reviewed.

### Observability

- Structured API logs with environment, route, status, latency, and correlation ID.
- Sentry or equivalent for grouped API, web, and mobile errors.
- Health/readiness endpoints and alerts for sustained 5xx, latency, failed migrations, saturation, and backup failure.
- Audit state transitions without logging contact details, exact coordinates, tokens, or WhatsApp content.

### Testing

- Unit tests for eligibility, matching, availability, geospatial rules, state transitions, authorization, and idempotency.
- Component tests for onboarding, permissions, forms, lists, and states.
- API/integration tests against PostgreSQL/PostGIS for transactions, ownership, conflicts, and queries.
- Playwright for web end-to-end; Maestro for mobile flows.
- Critical journeys: onboarding, create/publish request, browse/interest, review/accept, WhatsApp boundary, cancel, complete, location denial, and offline/error recovery.

## 11. Scalability and trade-offs

### Early MVP

Run one API modular monolith and one managed Postgres/PostGIS database with deterministic SQL discovery, bounded pagination, and no cache, queue, or search cluster.

### Thousands of users

Tune indexes and connection pooling, profile slow queries, add managed background jobs for imports/notifications if needed, and consider read replicas only after measured read pressure.

### Larger usage

Introduce workers, a read/search model, archival/partitioning, cache for proven safe read paths, and extracted integration/matching services only when workload, ownership, rate limits, or recovery requirements justify them. Do not pre-build these systems.

The main trade-off is operational simplicity versus independent scaling. For the MVP, simplicity is the higher-value choice.

## 12. Implementation phases

1. **Foundation:** monorepo, local PostGIS, migrations, contracts, CI, environments, monitoring, and architecture blockers.
2. **Authentication and eligibility:** managed auth, User mapping, protected API, and 18+ enforcement.
3. **Profile and location:** skill/UTR, approximate location/radius, availability, curated courts, and privacy-safe responses.
4. **Requests and discovery:** request lifecycle, PostGIS search, matching explanations, and core client screens.
5. **Interest, match, and hit lifecycle:** idempotent interest, approved acceptance state machine, My Hits, cancel, complete, report, and block.
6. **WhatsApp handoff:** consent rules, handoff action/fallback, eligibility enforcement, and redacted telemetry.
7. **Release hardening:** accessibility, offline/permission/stale-state tests, backups, rate limits, alerts, moderation operations, and controlled-geography launch validation.

## 13. Risks and open questions

### Key risks

- Acceptance and WhatsApp consent decisions affect core state, authorization, and data exposure.
- Ambiguous skill/UTR data can produce poor matches.
- Privacy-safe location may reduce precision and local supply may be insufficient.
- Club/court data may be incomplete or difficult to maintain.
- Web/iOS/Android release and QA scope is high for a small team.
- External WhatsApp handoff limits outcome visibility and recovery.

### Remaining open questions

1. Skill/UTR compatibility rules and missing-UTR matching behavior.
2. Club/court source, identifiers, coverage, and update ownership.
3. Availability windows, time zones, expiry, and Upcoming/Active semantics.
4. One-sided versus mutual acceptance and the Match/Hit state machine.
5. WhatsApp contact exchange, consent, fallback, and handoff event.
6. Report/block behavior, moderation ownership, and retention.
7. Proactive suggestion channel, frequency, and notification permissions.

## 14. Decision register

### Confirmed Requirements

- Tennis-first MVP for adults aged 18+.
- Web, iOS, and Android.
- Core profiles use a required four-value self-reported skill and optional unverified UTR; location/radius, availability, and preferred courts are separate profile sections.
- The initial location catalogue is the approved 12-area Melbourne pilot; profiles store an approximate area plus 5, 10, 15, 25, or 50 km radius and never store raw device coordinates.
- Looking for a Hit requests, nearby discovery, interest, acceptance, cancellation, and completion.
- WhatsApp after the approved match state.
- No in-app chat or multi-sport MVP functionality.

### Architecture Decisions

- TypeScript monorepo with Next.js web, Expo React Native mobile, and Fastify modular-monolith API.
- Managed PostgreSQL/PostGIS for transactional and geospatial data.
- Managed authentication with all application access mediated by the API.
- Supabase Auth email/password for MVP account creation and sign-in, with verification and recovery.
- Explicit 18+ self-attestation stored as an immutable status/method/timestamp audit event; no date of birth or identity documents.
- Privacy-preserving approximate location and server-side visibility enforcement.
- Deterministic, explainable, synchronous matching for MVP.
- Curated court data; no map marketplace or booking integration.
- WhatsApp handoff only; no message integration.
- No queue, cache, search service, object storage, or push infrastructure until justified by evidence.

### Recommendations

- Use Supabase managed Postgres, Vercel or equivalent web hosting, a managed API PaaS such as Render, Expo EAS, GitHub Actions, and Sentry or equivalent.
- Snapshot request matching criteria at publish time unless product chooses live profile inheritance.
- Start with in-product suggestions and manual location fallback.
- Use manual moderation for MVP safety reports until an operating model is defined.

### Assumptions

- A controlled launch geography can provide enough local supply.
- One profile can provide defaults for multiple requests.
- Exact logistics happen in WhatsApp after acceptance.
- Curated court data is feasible.
- Scale, availability, recovery, retention, and compliance targets remain unspecified.

### Open Questions

The open questions in section 13 remain product/API contract decisions. They do not invalidate this technical baseline but must be resolved before the Integration Developer defines the API contract.

## ADRs to create separately

Create these as individual ADR files under `docs/architecture/adr/`:

1. **ADR-001: Modular-monolith API** — Use one TypeScript API with domain modules instead of microservices.
2. **ADR-002: TypeScript monorepo** — Share contracts, validation, and pure domain rules across web, mobile, and API.
3. **ADR-003: PostgreSQL with PostGIS** — Keep transactional and nearby-search data in one managed database.
4. **ADR-004: API-mediated database access** — Keep clients away from direct database access so authorization and privacy remain centralized.
5. **ADR-005: Managed authentication** — Use managed OIDC/auth rather than custom credential and session infrastructure.
6. **ADR-006: Privacy-preserving location** — Store approximate location/area and radius, not exact home coordinates by default.
7. **ADR-007: Deterministic synchronous matching** — Use explainable SQL filters/scoring before queues, ML, or a search service.
8. **ADR-008: WhatsApp handoff without message integration** — Use an approved deep link/fallback and store no conversation content.
9. **ADR-009: Defer background infrastructure** — Do not add push notifications, queues, caches, or workers until a measured requirement exists.
