# MFE Product

A React Router 7 micro-frontend deployed as a Cloudflare Worker. Serves product information as HTML fragments for composition by the Shell, or as a standalone app.

## Fragment Pattern

When called with the `x-fragment: true` header, `root.tsx` skips the `<html>` wrapper and renders only the route content. This allows the Shell to embed the HTML directly via HTMLRewriter.

## Bindings

| Binding | Type | Description          |
|---------|------|----------------------|
| `DB`    | D1   | Products database    |

## Routes

| Path                       | Type     | Description                     |
|----------------------------|----------|---------------------------------|
| `/fragment/product/:id`    | Page     | Product card (name, price, description) |
| `/api/product/:id`         | JSON API | `{ id, name, price }` — used by MFE Cart |

## Database

```sql
CREATE TABLE products (id TEXT PK, name TEXT, price REAL, description TEXT);
```

Seed data: 4 products (`prod-1` to `prod-4`).

## Key Files

- `workers/app.ts` — CF entry point, detects fragment header
- `app/root.tsx` — Conditional `<html>` wrapper based on `isFragment`
- `app/routes/fragment.product.tsx` — Product fragment route
- `app/routes/api.product.tsx` — JSON API route
