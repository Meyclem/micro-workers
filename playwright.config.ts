import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  retries: 0,
  reporter: [["json", { outputFile: "test-results.json" }]],
  use: {
    baseURL: "http://localhost:8787",
    headless: true,
  },
  webServer: {
    command: "npx turbo dev",
    url: "http://localhost:5174/_mfe-product/",
    timeout: 45000,
    reuseExistingServer: true,
    stdout: "pipe",
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
});
