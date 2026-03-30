# Shell

The orchestrator worker. Handles routing, auth middleware, and composes HTML pages from MFE fragments using **HTMLRewriter**.

This is a pure Cloudflare Worker (no React Router).

## How It Works

1. Incoming request hits the shell
2. `/auth/*` requests are proxied to the Auth worker
3. `/_mfe-*/*` requests are proxied to the corresponding MFE (asset serving)
4. All other routes go through auth verification (cookie → Auth worker → UserContext)
5. The route is matched to a page config (see `src/pages.ts`) which defines slots
6. HTMLRewriter replaces `<div data-slot="name">` placeholders with fragment HTML fetched from MFE workers via Service Bindings
7. If a fragment fails or times out (3s), fallback HTML is used instead

## Service Bindings

| Binding       | Target                     |
|---------------|----------------------------|
| `AUTH`        | `micro-workers-auth`       |
| `MFE_PRODUCT` | `micro-workers-mfe-product` |
| `MFE_CART`    | `micro-workers-mfe-cart`   |

## Routes

| Path            | Behavior                              |
|-----------------|---------------------------------------|
| `/auth/*`       | Proxy to Auth worker                  |
| `/_mfe-product/*` | Proxy to MFE Product (assets)       |
| `/_mfe-cart/*`  | Proxy to MFE Cart (assets)            |
| `/`             | Composed page (default product)       |
| `/product/:id`  | Composed page (product + cart)        |

## Key Files

- `src/index.ts` — Main entry, routing and auth middleware
- `src/rewriter.ts` — HTMLRewriter fragment composition (~40 lines)
- `src/pages.ts` — Page/slot configuration
- `src/layout.ts` — HTML shell template with `data-slot` placeholders
- `src/router.ts` — URLPattern-based route matching
