---
name: No shell scripts for config
description: User prefers env vars and proper config over shell wrapper scripts
type: feedback
---

Use environment variables and proper tooling config instead of shell scripts for things like port configuration.

**Why:** Shell scripts add indirection and platform-specific issues. Env vars are cleaner and more standard.

**How to apply:** When configuring ports or other runtime params, use env vars read by the tools directly (e.g., vite.config.ts reading process.env) rather than wrapping commands in bash scripts.
