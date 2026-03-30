# Plan: Streaming + Islands Progressive Enhancement

## Context

The POC currently composes MFE fragments server-side via HTMLRewriter but has two gaps:
1. Fragments are buffered into strings before injection (no streaming)
2. No client-side JS in fragments — the cart form uses classic POST + redirect

Goal: add **streaming** (trivial, one-line) and **islands hydration** as progressive enhancement. Without JS, the form still works as POST + redirect. With JS, `fetch()` intercepts the submit for instant UI updates — no full page reload.

## Approach

- **Streaming**: pass `Response` directly to `el.replace()` instead of `await res.text()`
- **Islands**: each fragment that needs interactivity includes a `<script type="module">` that loads a standalone island entry. This entry calls `hydrateRoot()` on the fragment container, using serialized loader data from a `<script type="application/json">` tag
- **Shared deps**: React/ReactDOM loaded once via import map in shell `<head>`, island bundles externalize them
- **Shared component**: extract `AddToCartButton` used by both SSR route and island entry to guarantee hydration markup match

## Steps

### 1. Streaming — `apps/shell/src/rewriter.ts`

Replace lines 45-46:
```ts
const html = await res.text();
el.replace(html, { html: true });
```
with:
```ts
el.replace(res, { html: true });
```

### 2. Import map — `apps/shell/src/layout.ts`

Add before `</head>`:
```html
<script type="importmap">
{
  "imports": {
    "react": "https://esm.sh/react@19.2.4",
    "react/jsx-runtime": "https://esm.sh/react@19.2.4/jsx-runtime",
    "react-dom/client": "https://esm.sh/react-dom@19.2.4/client"
  }
}
</script>
```

### 3. Shared component — NEW `apps/mfe-cart/app/components/AddToCartButton.tsx`

Presentational component rendering the form + cart count. Props: `productId`, `price`, `cartCount`, optional `pending`, optional `onSubmit`. Used by both SSR and island to guarantee markup match.

### 4. Fragment route — `apps/mfe-cart/app/routes/fragment.add-to-cart.tsx`

- **Component**: wrap in `<div data-island="add-to-cart">`, use `AddToCartButton`, add `<script type="application/json" data-island-data="add-to-cart">` with serialized loader data, add `<script type="module" src="/_mfe-cart/assets/island-add-to-cart.js">`
- **Action**: if request has `x-island: true` header, return JSON `{ productId, cartCount }` instead of redirect. Otherwise keep the POST + redirect behavior.

### 5. Root fragment wrapper — `apps/mfe-cart/app/root.tsx`

No change needed — the fragment route component handles its own island markup.

### 6. Island entry — NEW `apps/mfe-cart/app/islands/add-to-cart.tsx`

Self-executing module that:
1. Finds `[data-island="add-to-cart"]` container
2. Reads serialized data from `script[data-island-data="add-to-cart"]`
3. Calls `hydrateRoot()` with `AddToCartButton` + `onSubmit` handler
4. `onSubmit`: `e.preventDefault()`, `fetch(action, { method: 'POST', headers: { 'x-island': 'true' } })`, update cart count from JSON response

### 7. Island build — NEW `apps/mfe-cart/vite.island.config.ts`

Vite library mode config:
- Entry: `app/islands/add-to-cart.tsx`
- Output: `build/client/assets/island-add-to-cart.js` (alongside RR7 client assets)
- Externals: `react`, `react/jsx-runtime`, `react-dom/client` (resolved via import map)
- `emptyOutDir: false`

### 8. Build script — `apps/mfe-cart/package.json`

Change `"build"` to: `"react-router build && vite build --config vite.island.config.ts"`

### 9. E2E tests — `e2e/app.spec.ts`

Add "Island hydration" test suite:
- **Test 1**: click "Add to cart", verify no full page reload (stash `window.__noReload`, check after click), verify cart count incremented, verify still on `/` with shell header
- **Test 2**: verify "Adding..." pending state during fetch (use `page.route` to slow the POST)

## Files changed

| File | Type |
|------|------|
| `apps/shell/src/rewriter.ts` | Modify (1 line) |
| `apps/shell/src/layout.ts` | Modify (add import map) |
| `apps/mfe-cart/app/components/AddToCartButton.tsx` | New |
| `apps/mfe-cart/app/routes/fragment.add-to-cart.tsx` | Modify |
| `apps/mfe-cart/app/islands/add-to-cart.tsx` | New |
| `apps/mfe-cart/vite.island.config.ts` | New |
| `apps/mfe-cart/package.json` | Modify (build script) |
| `e2e/app.spec.ts` | Modify (add tests) |

## Verification

1. `npx turbo typecheck` passes
2. `npx turbo build` passes (including island build)
3. `npm run test:e2e` — all existing tests still pass + new island hydration tests pass
4. Manual: `npm run dev`, login, click "Add to cart" — cart count updates without page reload
