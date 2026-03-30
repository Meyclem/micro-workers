import type { UserContext } from "@micro-workers/sdk";
import type { Env } from "./types.js";
import { signJwt, verifyJwt } from "./jwt.js";
import { parseCookies, setSessionCookie, clearSessionCookie } from "./session.js";

const USERS: Record<string, { password: string; name: string }> = {
  "admin@example.com": { password: "password123", name: "Admin User" },
};

function loginPage(error?: string): Response {
  return new Response(
    `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Login</title>
<style>
  body{font-family:system-ui;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#f5f5f5}
  form{background:#fff;padding:2rem;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,.1);width:320px}
  h1{margin:0 0 1.5rem;font-size:1.5rem}
  label{display:block;margin-bottom:.5rem;font-weight:500}
  input{width:100%;padding:.5rem;margin-bottom:1rem;border:1px solid #ccc;border-radius:4px;box-sizing:border-box}
  button{width:100%;padding:.75rem;background:#0066ff;color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:1rem}
  button:hover{background:#0052cc}
  .error{color:#d32f2f;margin-bottom:1rem;font-size:.875rem}
</style></head>
<body><form method="POST" action="/auth/login">
  <h1>Sign In</h1>
  ${error ? `<div class="error">${error}</div>` : ""}
  <label for="email">Email</label>
  <input type="email" id="email" name="email" required>
  <label for="password">Password</label>
  <input type="password" id="password" name="password" required>
  <button type="submit">Login</button>
</form></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/auth/login" && request.method === "GET") {
      return loginPage();
    }

    if (url.pathname === "/auth/login" && request.method === "POST") {
      const form = await request.formData();
      const email = form.get("email") as string;
      const password = form.get("password") as string;
      const user = USERS[email];
      if (!user || user.password !== password) {
        return loginPage("Invalid email or password");
      }
      const userContext: UserContext = { userId: crypto.randomUUID(), email, name: user.name };
      const token = await signJwt(userContext as unknown as Record<string, unknown>, env.JWT_SECRET);
      const sessionId = crypto.randomUUID();
      await env.SESSIONS.put(sessionId, token, { expirationTtl: 86400 });
      return new Response(null, {
        status: 302,
        headers: {
          Location: "/",
          "Set-Cookie": setSessionCookie(sessionId),
        },
      });
    }

    if (url.pathname === "/auth/logout") {
      const cookies = parseCookies(request.headers.get("cookie"));
      if (cookies.session) {
        await env.SESSIONS.delete(cookies.session);
      }
      return new Response(null, {
        status: 302,
        headers: {
          Location: "/auth/login",
          "Set-Cookie": clearSessionCookie(),
        },
      });
    }

    if (url.pathname === "/auth/verify") {
      const cookies = parseCookies(request.headers.get("cookie"));
      if (!cookies.session) return new Response("Unauthorized", { status: 401 });
      const token = await env.SESSIONS.get(cookies.session);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const payload = await verifyJwt(token, env.JWT_SECRET);
      if (!payload) return new Response("Unauthorized", { status: 401 });
      return Response.json(payload);
    }

    return new Response("Not Found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
