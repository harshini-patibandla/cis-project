# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### Patch & Update Management System (`patch-mgmt`)
A full-stack cybersecurity patch management dashboard at `/`.

**Features:**
- Dashboard with real-time stats, risk distribution pie chart, patch compliance bar chart, high-risk system analysis
- System inventory with version tracking, risk scores (0-100), outdated detection, search/filter
- Patch tracker with severity/status management, mark-as-applied workflow, days delayed tracking
- Alert center grouped by severity (Critical/High/Medium/Low), resolve workflow, filter by severity
- Rule-based risk engine: computes risk score from days since last patch, predicts breach probability

**DB tables:** `systems`, `patches`, `alerts`

**Backend routes:**
- `/api/systems` — CRUD
- `/api/patches` — CRUD + status management
- `/api/alerts` + `/api/alerts/:id/resolve`
- `/api/dashboard/summary`, `/api/dashboard/risk-distribution`, `/api/dashboard/high-risk-systems`, `/api/dashboard/patch-compliance`
