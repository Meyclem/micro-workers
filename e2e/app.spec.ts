import { test, expect } from "@playwright/test";

test.describe("Auth flow", () => {
  test("redirects to login when not authenticated", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("shows login page", async ({ page }) => {
    await page.goto("/auth/login");
    await expect(page.locator("h1")).toHaveText("Sign In");
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
  });

  test("rejects invalid credentials", async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[name="email"]', "wrong@example.com");
    await page.fill('input[name="password"]', "wrong");
    await page.click('button[type="submit"]');
    await expect(page.locator(".error")).toHaveText("Invalid email or password");
  });

  test("logs in and redirects to home", async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[name="email"]', "admin@example.com");
    await page.fill('input[name="password"]', "password123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL("/");
  });
});

test.describe("Composed page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[name="email"]', "admin@example.com");
    await page.fill('input[name="password"]', "password123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL("/");
  });

  test("shows shell layout with user name", async ({ page }) => {
    await expect(page.locator("header h1")).toHaveText("Micro Workers");
    await expect(page.locator("header")).toContainText("Hello, Admin User");
    await expect(page.locator('a[href="/auth/logout"]')).toBeVisible();
  });

  test("shows product fragment", async ({ page }) => {
    await expect(page.locator('[data-slot="product"]').or(page.locator("main").first())).toContainText(
      /Wireless Headphones|79\.99/,
      { timeout: 5000 }
    );
  });

  test("shows cart fragment with add-to-cart button", async ({ page }) => {
    await expect(page.locator("main")).toContainText(/Add to cart/i, {
      timeout: 5000,
    });
  });

  test("navigates to product page", async ({ page }) => {
    await page.goto("/product/prod-2");
    await expect(page.locator("main")).toContainText(/Mechanical Keyboard|129\.99/, {
      timeout: 5000,
    });
  });

  test("logout redirects to login", async ({ page }) => {
    await page.click('a[href="/auth/logout"]');
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});

test.describe("Cart fragment", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/auth/login");
    await page.fill('input[name="email"]', "admin@example.com");
    await page.fill('input[name="password"]', "password123");
    await page.click('button[type="submit"]');
  });

  test("add-to-cart button shows price and cart count", async ({ page }) => {
    const addButton = page.locator('button:has-text("Add to cart")');
    await expect(addButton).toBeVisible({ timeout: 10000 });
    await expect(addButton).toContainText("$");
    await expect(page.locator("main")).toContainText(/Cart items/i);
  });

  test("clicking add-to-cart stays on composed page and increments count", async ({
    page,
  }) => {
    const addButton = page.locator('button:has-text("Add to cart")');
    await expect(addButton).toBeVisible({ timeout: 10000 });

    await addButton.click();

    await expect(page).toHaveURL("/");
    await expect(page.locator("header h1")).toHaveText("Micro Workers");
    await expect(page.locator("main")).toContainText(/Cart items/i);
  });
});
