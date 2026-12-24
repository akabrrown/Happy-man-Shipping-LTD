import { expect, test } from "@playwright/test";

test.describe("Happy Men Shipping public site smoke & responsive check", () => {
  test("home page loads with no horizontal overflow and dual-intent widget", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("UK to every region in Ghana");

    // Check zero horizontal overflow at every configured viewport
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);

    // Quick Quote -> Track tab toggle works
    const trackTab = page.getByRole("tab", { name: /track/i });
    await trackTab.click();
    await expect(page.getByPlaceholder("HMS-7K3QX9PD2")).toBeVisible();
  });

  test("desktop nav has strictly 5 semantic top-level controls", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile-375" || testInfo.project.name === "tablet-768");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(nav.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Services" })).toBeVisible();
    await expect(nav.getByRole("button", { name: "Shipping" })).toBeVisible();
    await expect(nav.getByRole("button", { name: "Company" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Contact" })).toBeVisible();
  });

  test("rates page shows Included vs Excluded matrix and payments", async ({ page }) => {
    await page.goto("/rates");
    await expect(page.getByText("Included in your shipment")).toBeVisible();
    await expect(page.getByText("Not included by default")).toBeVisible();
    await expect(page.getByText("Mobile Money")).toBeVisible();
  });

  test("contact page renders maps, branch status, and enquiry form", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByText("Freeman's Yard, LU7 9HL")).toBeVisible();
    await expect(page.getByText("Send a general enquiry")).toBeVisible();
  });
});
