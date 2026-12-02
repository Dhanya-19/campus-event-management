import { expect, test } from "@playwright/test";

test("full student registration, login, and dashboard smoke flow", async ({ page }) => {
  const uniqueEmail = `e2e_${Date.now()}@campus.edu`;

  await page.goto("/register");
  await expect(page.getByRole("button", { name: /continue with google/i })).toBeVisible();

  await page.getByLabel("Full name").fill("E2E Student");
  await page.getByLabel("Email address").fill(uniqueEmail);
  await page.getByLabel(/USN/i).fill("1RV23CS099");
  await page.getByLabel(/Department/i).fill("CSE");
  await page.getByLabel("Password", { exact: true }).fill("StrongPass123!");
  await page.getByLabel("Confirm password", { exact: true }).fill("StrongPass123!");

  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel(/email/i).fill(uniqueEmail);
  await page.getByLabel(/^password/i).fill("StrongPass123!");
  await page.getByRole("button", { name: /sign in|log in/i }).click();

  await expect(page).toHaveURL(/\/student-dashboard/);
  await expect(page.getByText(/E2E Student|E2E/i).first()).toBeVisible();
});
