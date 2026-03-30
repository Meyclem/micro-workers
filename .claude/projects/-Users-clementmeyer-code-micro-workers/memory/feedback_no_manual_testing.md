---
name: No manual bash testing
description: User prefers automated tests (Playwright) over manual curl/bash testing
type: feedback
---

Use Playwright tests instead of manual curl/bash scripts to test the app.

**Why:** Manual bash testing is fragile, artisanal, and hard to read. Playwright handles server lifecycle and provides clear pass/fail results.

**How to apply:** When debugging failures, add targeted Playwright tests or adjust existing ones rather than running manual curl commands. Use the Playwright reporter output to understand what failed.
