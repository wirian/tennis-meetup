# Tennis Meetup

Tennis Meetup is a tennis-first MVP for helping adults find a suitable nearby player and arrange a hit.

This repository currently contains the approved product, UX, architecture, API, QA, and implementation-baseline documentation, the TM-001 through TM-005 application foundation, the reusable TM-006 authorization foundation, and the TM-007 core player-profile vertical slice.

## Prerequisites

- Node.js 20 or newer
- pnpm 11 or newer

Check the local toolchain:

```bash
node --version
pnpm --version
```

## Setup

From a clean checkout:

```bash
pnpm install
pnpm check
pnpm build
```

The web and mobile foundation shells can be run individually:

```bash
pnpm dev:web
pnpm dev:mobile
```

The client packages currently expose tested platform flow controllers and accessible screen contracts but do not yet render Next.js or Expo screens. Client-runtime bootstrap and rendered product UI remain follow-up foundation work.

## Environment configuration

Each application/service has a safe template:

- `apps/web/.env.example`
- `apps/mobile/.env.example`
- `services/api/.env.example`

Copy the relevant template to `.env.local` or `.env` for local work. Never commit those local files or real credentials. The templates contain names and placeholder values only.

## Supabase authentication

TM-004 uses Supabase Auth with email/password, email verification, and password recovery. Phone and social sign-in are deferred.

Before running authenticated flows:

1. Create separate Supabase projects for each deployed environment.
2. Enable email/password and email confirmation, configure the approved web/mobile redirect URLs, and use asymmetric JWT signing keys.
3. Put only the project URL and publishable key in the web/mobile public environment variables.
4. Configure the API issuer as `https://<project>.supabase.co/auth/v1` with audience `authenticated`. The API reads public signing keys from the issuer JWKS endpoint; it does not need a Supabase secret or service-role key.
5. Apply `pnpm db:migrate` to create the API-owned `users` identity map.

The web boundary uses Supabase's browser session adapter. The mobile boundary requires a platform-secure `MobileSecureStorage` implementation at Expo bootstrap and has no insecure persistence fallback. Both clients clear a rejected session on `401` and do not automatically retry writes.

## Adult eligibility

TM-005 adds the explicit 18+ self-attestation after sign-in. Web and mobile expose platform-specific flow destinations for `REQUIRED`, `ELIGIBLE`, and `RESTRICTED` states. The API records the first decision at `POST /api/v1/me/eligibility` and returns `ELIGIBILITY_REQUIRED` or `AGE_RESTRICTED` from protected matching routes as appropriate.

The database keeps one immutable eligibility audit event containing only the user relationship, status, method, and timestamp. It does not store a date of birth, identity document, or raw evidence. A restricted user can read their account state but cannot reverse the decision through the public API.

## Resource authorization

TM-006 provides server-side owner and participant authorization guards for later profile, request, interest, match, hit, handoff, and safety routes. Route handlers obtain the actor only from the verified access token; client-supplied user identifiers never establish ownership.

An ID-scoped resource that is missing or belongs to another user returns the same privacy-preserving `404 RESOURCE_NOT_FOUND`. A known action that is forbidden, such as targeting yourself with an interest, returns `403 FORBIDDEN`. Denials produce redacted structured audit logs without resource IDs, owner IDs, participant IDs, contact data, or request bodies.

The stories that introduce each concrete resource must provide a transaction-appropriate ownership or participant lookup and run horizontal-access tests before TM-006 is considered closed across that resource.

## Core player profile

TM-007 adds owner-only `GET /api/v1/me/profile` and `PUT /api/v1/me/profile` endpoints. The core write accepts a display name, one required self-reported skill value (`BEGINNER`, `DEVELOPING`, `INTERMEDIATE`, or `ADVANCED`), and an optional unverified UTR from 1.00 through 16.50 with at most two decimal places.

Location, availability, and preferred courts remain separate sections for TM-008 through TM-010. Core-profile updates do not clear those sections. Web and mobile share the typed API client and validation rules, preserve drafts after save failures, and expose the labels, help text, error focus, and announcement metadata required when the Next.js and Expo views are rendered.

## Approximate location and travel radius

TM-008 uses a curated 12-area Melbourne pilot: Melbourne CBD, Albert Park, Carlton, Richmond, South Yarra, Toorak, Kooyong, Hawthorn, Kew, Brunswick, Essendon, and Brighton. Stable area IDs, shared coarse centroids, and coarse resolution coverage are seeded from reviewed Victorian Government Vicmap locality data.

`POST /api/v1/locations/resolve` converts transient device latitude/longitude into one approved area. Coordinates are not persisted, returned, or included in application logs. `GET /api/v1/locations/areas` provides the manual fallback, and `PUT /api/v1/me/profile/location` stores only the selected area ID and a 5, 10, 15, 25, or 50 km radius (15 km default). Web and mobile flow contracts cover the permission explainer, denied/restricted/unavailable/failed/outside-pilot fallbacks, accessible validation, loading/empty/error/confirmation states, and retry-safe drafts.

## Local PostgreSQL/PostGIS

TM-002 uses separate PostGIS containers and credentials for development and integration tests. Docker with Compose is required for these commands.

Start both databases:

```bash
pnpm db:up
```

Copy `services/api/.env.example` to `services/api/.env`, then apply and verify the development database:

```bash
pnpm db:migrate
pnpm db:smoke
```

The migration runner applies contiguous `NNNN_lowercase_name.sql` files transactionally, records their checksums, rejects gaps or changed applied files, and safely reports failures without printing connection strings.

Run the real PostgreSQL/PostGIS integration suite against the isolated test container:

```bash
pnpm test:integration:db
```

Stop the local containers without deleting the development volume:

```bash
pnpm db:down
```

The test container uses temporary storage. Never place production database credentials in local environment files or `TEST_DATABASE_URL`.

## Local API and operational checks

After configuring `services/api/.env` and starting the development database, run the API:

```bash
pnpm dev:api
```

The default listener is `http://127.0.0.1:3001`. Liveness is available at `/health/live`; readiness is available at `/health/ready` and reports unavailable when PostgreSQL/PostGIS cannot be reached. Both responses include `X-Correlation-Id` without exposing dependency details.

Request logs contain only allowlisted operational metadata: environment, route template, status, latency, and correlation ID. Request bodies, authorization values, phone data, WhatsApp URLs, exact coordinates, and raw provider payloads are not logged.

## Workspace structure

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

## Common commands

| Command                    | Purpose                                                           |
| -------------------------- | ----------------------------------------------------------------- |
| `pnpm check`               | Formatting, lint, typecheck, and unit tests                       |
| `pnpm format`              | Format supported source/configuration files                       |
| `pnpm format:check`        | Verify formatting without changing files                          |
| `pnpm lint`                | Run ESLint across workspace source                                |
| `pnpm typecheck`           | Typecheck all workspace packages                                  |
| `pnpm test`                | Run all workspace unit tests                                      |
| `pnpm build`               | Compile all TypeScript workspace packages                         |
| `pnpm api:contract:check`  | Validate the approved OpenAPI specification                       |
| `pnpm db:up`               | Start isolated local development and test PostGIS containers      |
| `pnpm db:migrate`          | Apply versioned migrations to `DATABASE_URL`                      |
| `pnpm db:migrations:check` | Validate migration naming, order, and contents without a database |
| `pnpm db:smoke`            | Verify PostgreSQL/PostGIS connectivity                            |
| `pnpm test:integration:db` | Run API integration tests against `TEST_DATABASE_URL`             |
| `pnpm db:down`             | Stop local database containers                                    |

## Source-of-truth documents

- [Product Brief](docs/product/product-brief.md)
- [UX Design](docs/ux/user-flows.md)
- [Technical Architecture](docs/architecture/architecture.md)
- [API and Integration Design](docs/api/integration-design.md)
- [OpenAPI contract](docs/api/openapi.yaml)
- [MVP Backlog](docs/product/mvp-backlog.md)
- [QA Test Strategy](docs/qa/test-strategy.md)
