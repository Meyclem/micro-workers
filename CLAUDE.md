# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Micro-Workers is a lightweight micro-frontend framework built on React Router 7 (formerly Remix) and Cloudflare Workers. It uses Cloudflare Service Bindings for server-side fragment composition with zero network latency.

## Architecture

- **Monorepo** with npm workspaces (packages referenced as `@micro-workers/*`)
- **`apps/shell`** — Cloudflare Worker that handles routing, auth middleware, and composes HTML fragments from MFE workers via Service Bindings
- **`apps/auth`** — Cloudflare Worker handling OAuth2/OIDC flow (login/callback/logout), sessions stored in Cloudflare KV
- **`apps/mfe-*`** — Each micro-frontend is a standalone React Router 7 app deployed as a Cloudflare Worker. Each returns HTML fragments (no `<html>/<body>` wrapper), hydrated client-side as islands
- **`packages/sdk`** — Shared types (UserContext, FragmentManifest) and helpers, imported locally via workspaces

## Commands

```bash
# Install all dependencies (from root)
npm install

# Dev (per app)
npm run dev --workspace=apps/shell
npm run dev --workspace=apps/mfe-product

# Build (per app)
npm run build --workspace=apps/shell

# Deploy a single app
npx wrangler deploy --config apps/shell/wrangler.toml
npx wrangler deploy --config apps/mfe-product/wrangler.toml

# Typecheck
npm run typecheck --workspace=apps/shell

# Lint
npm run lint --workspace=apps/shell

# Test
npm run test --workspace=apps/mfe-product
```

## Key Conventions

- MFE workers receive user context via `x-user-context` header from the shell (never handle auth themselves)
- Each MFE has its own Cloudflare D1 database — no shared databases between MFEs
- Page composition is defined via slot configs in `apps/shell/src/pages/`
- Shell fetches all fragments in parallel via `Promise.all` on Service Bindings
- Fragments that fail/timeout are replaced with fallback HTML — graceful degradation
- All generated content (code, comments, plans, commits, docs) MUST be in English
