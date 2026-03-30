# Auth

A pure Cloudflare Worker handling fake authentication for the POC. Uses JWT (HMAC-SHA256 via Web Crypto) and Cloudflare KV for session storage.

## Bindings

| Binding      | Type | Description                |
|--------------|------|----------------------------|
| `SESSIONS`   | KV   | Session token storage      |
| `JWT_SECRET` | Var  | HMAC signing key           |

## Routes

| Method | Path            | Description                                  |
|--------|-----------------|----------------------------------------------|
| GET    | `/auth/login`   | Login form HTML                              |
| POST   | `/auth/login`   | Validate credentials, create session, redirect |
| GET    | `/auth/logout`  | Clear session + cookie, redirect to login    |
| GET    | `/auth/verify`  | Read session cookie → return UserContext JSON or 401 |

## Credentials

Hardcoded for the POC: `admin@example.com` / `password123`

## Key Files

- `src/index.ts` — Route handler
- `src/jwt.ts` — JWT sign/verify using `crypto.subtle`
- `src/session.ts` — Cookie parsing and Set-Cookie helpers
