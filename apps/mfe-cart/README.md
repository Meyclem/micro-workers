# MFE Cart

A React Router 7 micro-frontend deployed as a Cloudflare Worker. Provides the "Add to cart" button as an HTML fragment, demonstrating **client-side hydration** across micro-frontends.

## Fragment Pattern

Same as MFE Product — `root.tsx` skips the `<html>` wrapper when `x-fragment: true` is set.

## Bindings

| Binding       | Type            | Description                         |
|---------------|-----------------|-------------------------------------|
| `DB`          | D1              | Cart items database                 |
| `MFE_PRODUCT` | Service Binding | Fetches product price from MFE Product |

## Routes

| Path                              | Type   | Description                          |
|-----------------------------------|--------|--------------------------------------|
| `/fragment/add-to-cart/:productId` | Page   | Add-to-cart button + cart count      |

The loader fetches the product price via Service Binding to MFE Product, and the cart count from its own D1 database. The action handles form submissions (add/increment cart items).

## Hydration Proof

The "Add to cart" button is server-side rendered and becomes interactive on the client via `useFetcher`. This proves that React hydration works across micro-frontend boundaries when assets are served through the Shell's proxy.

## Database

```sql
CREATE TABLE cart_items (id TEXT PK, product_id TEXT UNIQUE, quantity INTEGER);
```

## Key Files

- `workers/app.ts` — CF entry point, detects fragment header
- `app/root.tsx` — Conditional `<html>` wrapper
- `app/routes/fragment.add-to-cart.tsx` — Cart fragment with loader, action, and hydrated component
