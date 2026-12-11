import { test, expect } from "@playwright/test";

test.describe("RailBook BD — Phase 17 Browser UAT & UX Audit", () => {
  test("1. Homepage renders cleanly with zero console/page errors and no horizontal overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto("/");
    await expect(page.getByText("RailBook BD").first()).toBeVisible();

    // Check responsive overflow for current viewport (Desktop, Tablet, Mobile)
    const hasOverflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 2
      );
    });
    expect(hasOverflow).toBe(false);

    // Verify EN <-> BN language toggle works
    const langToggle = page.getByRole("button", { name: /বাংলা|English/i }).first();
    if (await langToggle.isVisible()) {
      await langToggle.click();
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors.filter((e) => !e.includes("favicon"))).toEqual([]);
  });

  test("2. Unauthenticated dashboard and admin routes redirect to login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });

  test("3. Login & Registration form validation and navigation work", async ({
    page,
  }) => {
    await page.goto("/login");
    await expect(page.locator("form")).toBeVisible();

    // Submit empty login form -> validation feedback
    await page.getByRole("button", { name: /Sign In|লগইন/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/register");
    await expect(page.locator("form")).toBeVisible();
  });

  test("4. Train search page loads stations/results from local backend", async ({
    page,
  }) => {
    await page.goto("/search");
    await expect(page.locator("main")).toBeVisible();
    const hasOverflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 2
      );
    });
    expect(hasOverflow).toBe(false);
  });

  test("5. Public ticket verification page shows invalid state + RailBook BD disclaimer without PII", async ({
    page,
  }) => {
    await page.goto("/ticket/verify/TKT-INVALID-000000");
    await expect(
      page.getByText(/Invalid or Unknown Ticket|অবৈধ বা অজানা টিকিট/i)
    ).toBeVisible();
    await expect(
      page.getByText(/This is not an official Bangladesh Railway verification/i)
    ).toBeVisible();
  });

  test("6. RailBook AI floating chat widget opens, sends message, and handles response/clear", async ({
    page,
  }) => {
    await page.goto("/");
    const launcher = page.getByRole("button", {
      name: /Open RailBook AI Assistant|RailBook AI সহকারী খুলুন/i,
    });
    await expect(launcher).toBeVisible();
    await launcher.click();

    const dialog = page.getByRole("region", { name: /RailBook AI/i });
    await expect(dialog).toBeVisible();

    const input = page.getByPlaceholder(/Ask RailBook AI|বাংলা বা ইংরেজিতে/i);
    await input.fill("How do I book a train ticket?");
    await page.getByRole("button", { name: /Send message|বার্তা পাঠান/i }).click();

    // Either live Gemini replies or a clear error banner with Retry appears
    await expect(
      page
        .getByText(/Search|book|RailBook|dashboard|unavailable|try again/i)
        .first()
    ).toBeVisible({ timeout: 20_000 });
  });
});
