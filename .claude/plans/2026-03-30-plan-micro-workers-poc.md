# Plan: Micro-Workers POC

## Context

Build a lightweight micro-frontend framework POC proving that React Router 7 + Cloudflare Workers + HTMLRewriter can replace heavy solutions like Kobi (Adeo). The POC must demonstrate:
1. SSR streaming composition of multiple fragments on a single page
2. Shared auth across all MFEs via a dedicated worker
3. Independent deployability per MFE
4. Client-side hydration (islands pattern)

## Key decisions
- **Fake auth** (JWT signed locally via Web Crypto, sessions in KV)
- **Streaming** via HTMLRewriter with `el.replace(response, { html: true })` — zero-copy streaming
- **Shell** is a pure CF Worker (no React Router)
- **Slots** use `<div data-slot="name"></div>` (HTMLRewriter uses CSS selectors)
- **Fragment detection**: `x-fragment: true` header → `root.tsx` conditionally skips `<html>` wrapper
- **Asset proxying**: each MFE sets `base: "/_mfe-name/"` in Vite, shell proxies to correct service binding

## Structure

```
micro-workers/
├── apps/
│   ├── shell/              ← Pure CF Worker: auth middleware + HTMLRewriter composition
│   ├── auth/               ← Pure CF Worker: fake OAuth + KV sessions
│   ├── mfe-product/        ← React Router 7 app: product fragment SSR
│   └── mfe-cart/           ← React Router 7 app: cart fragment + client hydration
├── packages/
│   └── sdk/                ← Shared types + helpers (zero runtime deps)
├── package.json            ← npm workspaces
├── turbo.json
├── tsconfig.base.json
└── .github/workflows/ci.yml
```

---

## Phase 0: Monorepo scaffolding

### Files to create/modify

**`package.json`** (root)
- `"workspaces": ["apps/*", "packages/*"]`
- `"type": "module"`, `"private": true`
- devDependencies: `turbo`, `typescript`, `wrangler` (all pinned exact versions)
- Scripts: `dev`, `build`, `typecheck`, `lint` → all delegate to turbo

**`turbo.json`**
- `tasks.build`: outputs `["dist/**", "build/**", ".wrangler/**"]`, dependsOn `["^build"]`
- `tasks.typecheck`: dependsOn `["^build"]`
- `tasks.dev`: cache false, persistent true

**`tsconfig.base.json`**
- `strict`, `target: "ES2022"`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `skipLibCheck`, `verbatimModuleSyntax`

**`.gitignore`** — update: add `node_modules/`, `dist/`, `build/`, `.wrangler/`, `.turbo/`, `.dev.vars`

**`.npmrc`** — `save-exact=true`

### Verification
- `npm install` succeeds
- `npx turbo build` resolves workspace graph

---

## Phase 1: `packages/sdk`

### Files

**`packages/sdk/package.json`** — `@micro-workers/sdk`, build with tsc, exports `./dist/index.js`

**`packages/sdk/tsconfig.json`** — extends base, `outDir: "./dist"`, `declaration: true`

**`packages/sdk/src/types.ts`**
- `UserContext`: `{ userId, email, name }`
- `SlotConfig`: `{ slotName, service, path, fallbackHtml }`
- `PageConfig`: `{ route, slots: SlotConfig[] }`

**`packages/sdk/src/helpers.ts`**
- `getUserFromRequest(req)` — reads `x-user-context` header, parses JSON
- Constants: `FRAGMENT_HEADER`, `USER_CONTEXT_HEADER`
- `createFragmentRequest(path, userContext)` — builds Request with correct headers

**`packages/sdk/src/index.ts`** — re-exports all

### Verification
- `npm run build -w packages/sdk` → produces `dist/` with `.js` + `.d.ts`

---

## Phase 2: `apps/auth`

Pure CF Worker. No framework.

### Files

**`apps/auth/wrangler.jsonc`**
- name: `micro-workers-auth`
- main: `src/index.ts`
- KV namespace binding: `SESSIONS`
- var: `JWT_SECRET`

**`apps/auth/src/index.ts`** — Route matcher:
- `GET /auth/login` → login page HTML
- `POST /auth/login` → validate hardcoded creds, create JWT + KV session, set cookie, redirect `/`
- `GET /auth/logout` → clear KV + cookie, redirect `/auth/login`
- `GET /auth/verify` → read cookie → lookup KV → return UserContext JSON or 401

**`apps/auth/src/jwt.ts`** — `signJwt` / `verifyJwt` using `crypto.subtle` HMAC-SHA256

**`apps/auth/src/session.ts`** — cookie parsing, `Set-Cookie` creation, KV get/put/delete

### Verification
- `wrangler dev` → visit `/auth/login`, login with `admin@example.com` / `password123`
- `curl /auth/verify -H "Cookie: session=<id>"` → UserContext JSON

---

## Phase 3: `apps/mfe-product`

React Router 7 + Cloudflare adapter. The fragment rendering pattern is defined here and reused by mfe-cart.

### Files

**`apps/mfe-product/wrangler.jsonc`**
- name: `micro-workers-mfe-product`
- D1 binding: `DB` → `mfe-product-db`

**`apps/mfe-product/vite.config.ts`**
- Plugins: `cloudflare({ viteEnvironment: { name: "ssr" } })`, `tailwindcss()`, `reactRouter()`, `tsconfigPaths()`
- `base: "/_mfe-product/"` (for asset proxying through shell)

**`apps/mfe-product/react-router.config.ts`** — `{ ssr: true }`

**`apps/mfe-product/workers/app.ts`** — Standard CF entry, detects `x-fragment` header, passes `isFragment` in load context

**`apps/mfe-product/app/root.tsx`** — KEY PATTERN:
```tsx
export default function Root({ loaderData }) {
  if (loaderData.isFragment) return <Outlet />;
  return <html>...<Outlet />...</html>;
}
```

**`apps/mfe-product/app/routes/product.tsx`** — route `fragment/product/:id`
- Loader: queries D1 `SELECT * FROM products WHERE id = ?`
- Component: renders product name, price, description, characteristics

**`apps/mfe-product/app/routes/api-product.ts`** — route `api/product/:id`
- Loader only, returns JSON `{ id, name, price }` (used by mfe-cart)

**`apps/mfe-product/db/schema.sql`** + **`db/seed.sql`** — 4 products

### Verification
- `npm run dev` → visit `/fragment/product/prod-1` (standalone mode, full HTML)
- `curl -H "x-fragment: true" /fragment/product/prod-1` → bare HTML fragment, no `<html>` wrapper

---

## Phase 4: `apps/mfe-cart`

Same structure as mfe-product. Adds Service Binding to product + client-side hydration proof.

### Files

**`apps/mfe-cart/wrangler.jsonc`**
- name: `micro-workers-mfe-cart`
- D1 binding: `DB` → `mfe-cart-db`
- Service binding: `MFE_PRODUCT` → `micro-workers-mfe-product`

**`apps/mfe-cart/vite.config.ts`** — `base: "/_mfe-cart/"`

**`apps/mfe-cart/workers/app.ts`**, **`app/root.tsx`**, **`app/entry.server.tsx`** — same pattern as mfe-product

**`apps/mfe-cart/app/routes/add-to-cart.tsx`** — route `fragment/add-to-cart/:productId`
- Loader: calls `env.MFE_PRODUCT.fetch("/api/product/:id")` for price, queries D1 for current cart count
- Component: "Add to cart" button with price, uses `useFetcher` for form submission
- Action: inserts/updates `cart_items` in D1
- **This is the hydration proof** — button is SSR'd and becomes interactive on client

**`apps/mfe-cart/db/schema.sql`** — `cart_items` table

### Verification
- Visit standalone `/fragment/add-to-cart/prod-1` → see button with price
- Click button → cart count increments (client hydration works)
- `curl -H "x-fragment: true"` → bare fragment HTML

---

## Phase 5: `apps/shell`

The orchestrator. Pure CF Worker + HTMLRewriter.

### Files

**`apps/shell/wrangler.jsonc`**
- Service bindings: `AUTH`, `MFE_PRODUCT`, `MFE_CART`

**`apps/shell/src/index.ts`** — Main entry:
1. `/auth/*` → proxy to `env.AUTH.fetch(request)`
2. `/_mfe-product/*` → proxy to `env.MFE_PRODUCT.fetch()` (assets)
3. `/_mfe-cart/*` → proxy to `env.MFE_CART.fetch()` (assets)
4. Auth middleware: `env.AUTH.fetch("/auth/verify")` with cookie → UserContext or redirect
5. Match route → page config → compose with HTMLRewriter

**`apps/shell/src/pages.ts`** — Page configs:
- `/product/:id` → slots: `product` (MFE_PRODUCT, `/fragment/product/:id`) + `cart` (MFE_CART, `/fragment/add-to-cart/:id`)
- `/` → default product page or product listing

**`apps/shell/src/router.ts`** — `URLPattern`-based route matching, resolves params

**`apps/shell/src/layout.ts`** — Returns full HTML string with `<div data-slot="name"></div>` placeholders, header/nav/footer, user name + logout link

**`apps/shell/src/rewriter.ts`** — THE CORE (~40 lines):
```ts
function composeFragments(shellHtml, slots, env, userContext) {
  const shellResponse = new Response(shellHtml, { headers: { "content-type": "text/html" } });
  let rewriter = new HTMLRewriter();
  for (const slot of slots) {
    rewriter = rewriter.on(`[data-slot="${slot.slotName}"]`, {
      async element(el) {
        try {
          const res = await env[slot.service].fetch(
            new Request(`https://internal${slot.path}`, {
              headers: { "x-fragment": "true", "x-user-context": JSON.stringify(userContext) }
            })
          );
          if (!res.ok) { el.replace(slot.fallbackHtml, { html: true }); return; }
          el.replace(res, { html: true });
        } catch { el.replace(slot.fallbackHtml, { html: true }); }
      }
    });
  }
  return rewriter.transform(shellResponse);
}
```

**`apps/shell/src/types.ts`** — `Env` interface with `AUTH`, `MFE_PRODUCT`, `MFE_CART` as `Fetcher`

### Verification
- Run all 4 workers locally
- Visit shell → redirect to `/auth/login`
- Login → redirected to `/product/prod-1`
- See composed page: product details (from mfe-product) + add-to-cart button (from mfe-cart)
- Click add-to-cart → client hydration works
- Navigate to `/product/prod-2` → different product
- Logout → back to login

---

## Phase 6: CI/CD

**`.github/workflows/ci.yml`**
- On PR: `npm ci` → `turbo typecheck` → `turbo build`
- On push to main: same checks + matrix deploy (auth, mfe-product, mfe-cart, shell)
- Single secret: `CF_API_TOKEN`
- First deploy must be manual in order: auth → mfe-product → mfe-cart → shell

---

## Pitfalls to watch

1. **Client hydration across fragments** — MFE assets must be reachable via the shell's origin. The `base` config in Vite + asset proxying in shell handles this.
2. **HTMLRewriter sequential blocking** — Async handlers run as elements are encountered in HTML stream. A slow fragment blocks downstream content. Add `AbortSignal.timeout(3000)` to fragment fetches.
3. **Local multi-worker dev** — Service bindings in `wrangler dev` can be finicky. Use `wrangler dev -c` with multiple configs if needed.
4. **React hydration mismatch** — Fragment HTML must not be modified by the shell. `el.replace()` preserves content exactly.

## Execution order

Phase 0 → Phase 1 → Phase 2 + Phase 3 (parallel) → Phase 4 → Phase 5 → Phase 6
