import { defineConfig } from "@playwright/test";

const TEST_SHELL_PORT = 11010;
const TEST_AUTH_PORT = 11020;
const TEST_MFE_PRODUCT_PORT = 11030;
const TEST_MFE_CART_PORT = 11040;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  retries: 0,
  reporter: [["json", { outputFile: "test-results.json" }]],
  use: {
    baseURL: `http://localhost:${TEST_SHELL_PORT}`,
    headless: true,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `export SHELL_PORT=${TEST_SHELL_PORT} AUTH_PORT=${TEST_AUTH_PORT} MFE_PRODUCT_PORT=${TEST_MFE_PRODUCT_PORT} MFE_CART_PORT=${TEST_MFE_CART_PORT} && npx turbo dev`,
    url: `http://localhost:${TEST_MFE_PRODUCT_PORT}/_mfe-product/`,
    timeout: 45000,
    reuseExistingServer: false,
    stdout: "pipe",
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
});
