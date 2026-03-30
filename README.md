# Micro-Workers

A lightweight micro-frontend framework POC built on **React Router 7** and **Cloudflare Workers**, using **HTMLRewriter** for server-side fragment composition with zero network latency via Service Bindings.

## Architecture

```
                         Browser
                           │
                           ▼
                   ┌───────────────┐
                   │     Shell     │ :8787
                   │  (CF Worker)  │
                   │  HTMLRewriter │
                   └──┬─────┬────┬┘
          Service     │     │    │     Service
          Binding     │     │    │     Binding
              ┌───────┘     │    └───────┐
              ▼             ▼            ▼
     ┌──────────────┐ ┌─────────┐ ┌──────────────┐
     │ MFE Product  │ │  Auth   │ │   MFE Cart   │
     │ (RR7 + CF)   │ │ (CF KV) │ │ (RR7 + CF)   │
     │ D1 [products]│ │         │ │ D1 [cart]    │
     └──────────────┘ └─────────┘ └──────┬───────┘
                                         │ Service Binding
                                         ▼
                                   MFE Product
                                  (price lookup)
```

**Key concepts:**
- The **Shell** is the entry point — it handles routing, auth middleware, and composes HTML fragments from MFE workers
- Each **MFE** is a standalone React Router 7 app that returns HTML fragments (no `<html>` wrapper) when called with the `x-fragment: true` header
- **Auth** is a pure CF Worker handling fake OAuth with JWT + KV sessions
- Communication between workers uses **Service Bindings** (in-process calls, no HTTP overhead)
- Fragments that fail or timeout are replaced with fallback HTML (graceful degradation)

## Quick Start

```bash
# Install dependencies
npm install

# Seed local D1 databases
cd apps/mfe-product && npx wrangler d1 execute mfe-product-db --local --file=db/schema.sql
npx wrangler d1 execute mfe-product-db --local --file=db/seed.sql
cd ../mfe-cart && npx wrangler d1 execute mfe-cart-db --local --file=db/schema.sql
cd ../..

# Start all workers
npm run dev

# Run e2e tests
npm run test:e2e
```

Then open http://localhost:10010 — you'll be redirected to login.
Use `admin@example.com` / `password123`.

## Project Structure

```
micro-workers/
├── apps/
│   ├── shell/           → Orchestrator (HTMLRewriter composition)
│   ├── auth/            → Authentication (JWT + KV sessions)
│   ├── mfe-product/     → Product micro-frontend (React Router 7)
│   └── mfe-cart/        → Cart micro-frontend (React Router 7)
├── packages/
│   └── sdk/             → Shared types (UserContext, SlotConfig) and helpers
├── e2e/                 → Playwright e2e tests
├── turbo.json           → Turborepo task config
└── tsconfig.base.json   → Shared TypeScript config
```

## Dev Ports

| Service     | Dev (npm run dev) | Test (Playwright) |
|-------------|-------------------|-------------------|
| Shell       | 10010             | 11010             |
| Auth        | 10020             | 11020             |
| MFE Product | 10030             | 11030             |
| MFE Cart    | 10040             | 11040             |

Ports are configurable via env vars (`SHELL_PORT`, `AUTH_PORT`, `MFE_PRODUCT_PORT`, `MFE_CART_PORT`).

## Adding a New MFE

1. Scaffold: `cd apps && npx create-react-router@latest mfe-xxx --template cloudflare`
2. Set `base: "/_mfe-xxx/"` in `vite.config.ts` and `basename: "/_mfe-xxx/"` in `react-router.config.ts`
3. Add `server: { allowedHosts: true }` in `vite.config.ts` (required for service binding calls)
4. Implement the fragment pattern in `app/root.tsx` — skip `<html>` wrapper when `isFragment` is true
5. Detect `x-fragment` header in `workers/app.ts` and pass `isFragment` + `userContext` in load context
6. Add the service binding in `apps/shell/wrangler.jsonc`
7. Add asset proxy route (`/_mfe-xxx/*`) in `apps/shell/src/index.ts`
8. Add slot configs in `apps/shell/src/pages.ts`

## Commands

```bash
npm run dev                              # Start all workers (turbo)
npm run build                            # Build all packages
npm run typecheck                        # Typecheck all packages
npm run test:e2e                         # Run Playwright e2e tests

# Per workspace
npm run dev -w apps/shell                # Start a single worker
npm run build -w apps/mfe-product        # Build a single app
npm run typecheck -w apps/auth           # Typecheck a single app

# Deploy (requires CF_API_TOKEN)
npx wrangler deploy --config apps/shell/wrangler.jsonc
```

## Deployment

First deploy must be in order: `auth` → `mfe-product` → `mfe-cart` → `shell` (service bindings need targets to exist).

CI/CD is configured in `.github/workflows/ci.yml`:
- **On PR**: install → typecheck → build
- **On push to main**: same checks + sequential deploy of all workers
