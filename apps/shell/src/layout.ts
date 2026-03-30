import type { UserContext } from "@micro-workers/sdk";

export function renderLayout(user: UserContext): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Micro Workers</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; background: #f5f5f5; color: #333; }
    header { background: #0066ff; color: #fff; padding: 1rem 2rem; display: flex; justify-content: space-between; align-items: center; }
    header h1 { font-size: 1.25rem; }
    header nav { display: flex; gap: 1rem; align-items: center; }
    header a { color: #fff; text-decoration: none; }
    header a:hover { text-decoration: underline; }
    main { max-width: 960px; margin: 2rem auto; padding: 0 1rem; display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; }
    footer { text-align: center; padding: 2rem; color: #666; font-size: 0.875rem; }
  </style>
</head>
<body>
  <header>
    <h1>Micro Workers</h1>
    <nav>
      <span>Hello, ${user.name}</span>
      <a href="/auth/logout">Logout</a>
    </nav>
  </header>
  <main>
    <div data-slot="product"></div>
    <div data-slot="cart"></div>
  </main>
  <footer>Micro-Frontend POC — Cloudflare Workers + React Router 7</footer>
</body>
</html>`;
}
