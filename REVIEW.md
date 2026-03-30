# Code Review — `feat/micro-workers-poc`

**Branch:** `feat/micro-workers-poc`
**Commits:** 9 | **Files:** 81 | **Lines added:** ~6700
**Date:** 2026-03-31

---

## Critical Issues

### 1. XSS in shell layout — user.name not escaped

**File:** `apps/shell/src/layout.ts:26`

User name is directly interpolated into HTML without escaping. A name containing `<script>` would execute in the browser.

```typescript
<span>Hello, ${user.name}</span>
```

**Fix:** HTML-escape user.name before rendering.

---

### 2. XSS via fragment HTML injection

**File:** `apps/shell/src/rewriter.ts:42-48`

Fragment HTML from MFE workers is inserted with `{ html: true }` without any sanitization. If an upstream MFE returns malicious HTML, it renders directly.

```typescript
el.replace(html, { html: true });
```

**Fix:** Sanitize fragment HTML or enforce strict CSP policies.

---

### 3. Hardcoded credentials in source code

**File:** `apps/auth/src/index.ts:6-8`

Plaintext password `password123` hardcoded in source. Acceptable for a POC but must be clearly documented as such and never deployed to production.

```typescript
const USERS: Record<string, { password: string; name: string }> = {
  "admin@example.com": { password: "password123", name: "Admin User" },
};
```

---

### 4. JWT secret committed to repo

**File:** `apps/auth/wrangler.jsonc:12`

```json
"JWT_SECRET": "dev-secret-change-in-production"
```

Anyone with code access can forge JWT tokens. Use `wrangler secret put JWT_SECRET` for production.

---

### 5. JWT tokens never expire

**File:** `apps/auth/src/jwt.ts`

No `exp` claim is set in `signJwt()` and no expiration check in `verifyJwt()`. Tokens are valid forever.

**Fix:** Add `exp` claim at sign time, validate it at verify time.

---

## High Severity Issues

### 6. No runtime validation of UserContext

**File:** `packages/sdk/src/helpers.ts:10`

`JSON.parse(header) as UserContext` casts without verifying required fields (`userId`, `email`, `name`). Malformed headers silently pass through.

**Fix:** Add runtime field validation or use a schema validator (Zod).

---

### 7. No CSRF protection

Login form (`apps/auth/src/index.ts`) and add-to-cart form (`apps/mfe-cart/app/routes/fragment.add-to-cart.tsx`) perform state-changing POST requests without CSRF tokens.

---

### 8. Dead code in SDK — `createFragmentRequest()` unused

**File:** `packages/sdk/src/helpers.ts:16-26`

Exported function never imported anywhere. Shell manually constructs requests in `rewriter.ts`.

**Fix:** Remove it or refactor apps to use it.

---

### 9. Inconsistent TypeScript versions

Root `package.json` uses `typescript@6.0.2`, MFE apps use `typescript@5.9.3`. This can cause type-checking inconsistencies across packages.

**Fix:** Align on a single version across the monorepo.

---

### 10. Incomplete CI pipeline

**File:** `.github/workflows/ci.yml`

Only runs `typecheck` and `build`. Missing:
- Linting (no ESLint configured at all)
- Unit tests (SDK has zero tests)
- E2E tests

---

### 11. No timeout on auth verification request

**File:** `apps/shell/src/index.ts:26`

```typescript
const authResponse = await env.AUTH.fetch(verifyRequest);
```

If the auth service hangs, the shell worker blocks indefinitely.

**Fix:** Add `signal: AbortSignal.timeout(5000)` to the request.

---

### 12. Potential open redirect in add-to-cart

**File:** `apps/mfe-cart/app/routes/fragment.add-to-cart.tsx:39-43`

```typescript
const referer = request.headers.get("referer");
if (referer) {
  return redirect(new URL(referer).pathname);
}
```

The referer header is not validated against the request origin. `new URL(referer)` can also throw on malformed input.

**Fix:** Validate that referer origin matches request origin, wrap in try-catch.

---

## Medium Severity Issues

### 13. No linting configured

`turbo.json` defines an empty `lint: {}` task. No ESLint or Prettier configuration exists in the repo.

---

### 14. Inconsistent naming between MFEs

- `apps/mfe-product/workers/app.ts` uses `userContext`
- `apps/mfe-cart/workers/app.ts` uses `user`

Standardize on one name across all MFEs.

---

### 15. Stack traces exposed in production

**Files:** `apps/mfe-product/app/root.tsx`, `apps/mfe-cart/app/root.tsx`

Error boundaries render full stack traces. These should only be shown in development mode.

---

### 16. Fragile E2E test selectors

**File:** `e2e/app.spec.ts:49-52`

```typescript
await expect(
  page.locator('[data-slot="product"]').or(page.locator("main").first())
).toContainText(...)
```

The `.or()` fallback can mask real fragment composition failures, leading to false positive passes.

---

### 17. Playwright only tests Chromium with zero retries

**File:** `playwright.config.ts`

Only Chromium is configured. `retries: 0` means any flaky test immediately fails CI. Consider adding Firefox/WebKit and `retries: process.env.CI ? 2 : 0`.

---

### 18. No error handling for auth JSON parsing

**File:** `apps/shell/src/index.ts:35`

```typescript
const userContext = (await authResponse.json()) as UserContext;
```

If auth returns invalid JSON, the worker crashes. Wrap in try-catch.

---

### 19. Missing security headers

Shell responses lack `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, and `Cache-Control` headers. Auth responses also lack security headers.

---

### 20. No rate limiting on login

**File:** `apps/auth/src/index.ts`

No rate limiting on the login endpoint. Vulnerable to brute force attacks.

---

### 21. Session cookie missing `Secure` flag

**File:** `apps/auth/src/session.ts:12`

Cookie is set without `Secure` flag, meaning it will be transmitted over HTTP.

---

### 22. Playwright startup URL mismatch

**File:** `playwright.config.ts:19-21`

`webServer.url` checks `TEST_MFE_PRODUCT_PORT` but tests use `baseURL` on `TEST_SHELL_PORT`. Playwright should wait for the shell to be ready, not the MFE.

---

## Positive Points

- Well-designed micro-frontend architecture with Cloudflare Service Bindings (zero network latency)
- Graceful degradation with fallback HTML when a fragment fails
- Strict `tsconfig.base.json` with good settings (verbatimModuleSyntax, isolatedModules, declaration maps)
- Good E2E coverage of main flows (auth, navigation, cart)
- Clean monorepo setup with Turborepo + npm workspaces
- Clear separation of concerns (shell / auth / MFEs / SDK)
- ESM-first approach throughout

---

## Recommended Priority Actions

1. **Escape `user.name` in layout** — immediate XSS fix
2. **Add `exp` to JWT and validate it** — tokens must expire
3. **Validate `UserContext` at runtime in SDK** — prevent silent malformed data
4. **Document that hardcoded credentials are POC-only** — or move to env/secrets
5. **Configure ESLint and add to CI** — baseline code quality
6. **Add timeout to auth verification** — prevent shell from hanging
7. **Validate referer origin in add-to-cart redirect** — prevent open redirect
