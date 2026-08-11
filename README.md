# Tennis Meetup

Tennis Meetup is a tennis-first MVP for helping adults find a suitable nearby player and arrange a hit.

This repository currently contains the approved product, UX, architecture, API, QA, and implementation-baseline documentation plus the TM-001 TypeScript monorepo foundation.

## Prerequisites

- Node.js 18.17 or newer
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

The foundation shells can be run individually:

```bash
pnpm dev:web
pnpm dev:mobile
pnpm dev:api
```

Each command confirms that the corresponding workspace boundary is available. Product UI, mobile screens, API routes, authentication, and database behavior are implemented by later stories.

## Environment configuration

Each application/service has a safe template:

- `apps/web/.env.example`
- `apps/mobile/.env.example`
- `services/api/.env.example`

Copy the relevant template to `.env.local` or `.env` for local work. Never commit those local files or real credentials. The templates contain names and placeholder values only.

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

| Command | Purpose |
|---|---|
| `pnpm check` | Formatting, lint, typecheck, and unit tests |
| `pnpm format` | Format supported source/configuration files |
| `pnpm format:check` | Verify formatting without changing files |
| `pnpm lint` | Run ESLint across workspace source |
| `pnpm typecheck` | Typecheck all workspace packages |
| `pnpm test` | Run all workspace unit tests |
| `pnpm build` | Compile all TypeScript workspace packages |

## Source-of-truth documents

- [Product Brief](docs/product/product-brief.md)
- [UX Design](docs/ux/user-flows.md)
- [Technical Architecture](docs/architecture/architecture.md)
- [API and Integration Design](docs/api/integration-design.md)
- [OpenAPI contract](docs/api/openapi.yaml)
- [MVP Backlog](docs/product/mvp-backlog.md)
- [QA Test Strategy](docs/qa/test-strategy.md)
