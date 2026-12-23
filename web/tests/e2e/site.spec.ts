import { expect, test } from "@playwright/test";
import { collectConsoleErrors, expectAnswer, resetAnonRateLimit } from "./helpers";

test("the statement on the home page recounts as you change it", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto("/");
  const answer = page.locator(".answer");
  await expect(answer).toHaveText("No.");
  await page.getByRole("button", { name: "Put it right" }).click();
  await expect(answer).toHaveText("Yes.");
  const rent = page.getByLabel("Balance, 02 Sep, UPI/RENT/SEP");
  await rent.fill("50000");
  await expect(answer).toHaveText("No.");
  expect(errors).toEqual([]);
});

test("a visitor gets from the home page to a finished report in two clicks", async ({ page }) => {
  await resetAnonRateLimit();
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Check a statement" }).first().click();
  await page.getByRole("button", { name: "Try the sample" }).click();
  await expectAnswer(page, "No, it doesn’t add up.");
  await expect(page.getByRole("link", { name: "Sign in to keep reports" })).toHaveAttribute("href", "/login?next=/check");
});

test("a PDF dropped on the home page is checked", async ({ page }) => {
  await resetAnonRateLimit();
  await page.goto("/", { waitUntil: "networkidle" });
  const data = await page.evaluateHandle(async () => {
    const pdf = await (await fetch("/sample-statement.pdf")).blob();
    const transfer = new DataTransfer();
    transfer.items.add(new File([pdf], "dropped.pdf", { type: "application/pdf" }));
    return transfer;
  });
  await page.dispatchEvent("body", "dragover", { dataTransfer: data });
  await expect(page.getByText("Let go. We’ll add it up.")).toBeVisible();
  await page.dispatchEvent("body", "drop", { dataTransfer: data });
  await expect(page).toHaveURL(/\/check/);
  await expectAnswer(page, "No, it doesn’t add up.");
  await expect(page.getByText("dropped.pdf")).toBeVisible();
});

test("signed-in pages send you to sign in, and back", async ({ page }) => {
  await page.goto("/account/api-keys");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Fapi-keys/);
});

test("a sign-in link can't send you to another site", async ({ page }) => {
  await page.goto("/login?next=//evil.example");
  await expect(page.locator("input[name=next]")).toHaveValue("/documents");
});

for (const path of ["/", "/check", "/developers", "/security", "/privacy", "/terms", "/refunds", "/contact", "/login", "/signup", "/account/reset-password", "/auth/error", "/no-such-page"]) {
  test(`${path} has one heading, fits a phone and logs no errors`, async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors.filter((e) => !(path === "/no-such-page" && e.includes("404")))).toEqual([]);
  });
}

test("every link on the public pages goes somewhere", async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of ["/", "/developers", "/security", "/privacy", "/terms", "/refunds", "/contact", "/login", "/signup"]) {
    await page.goto(path);
    for (const href of await page.locator("a[href^='/']").evaluateAll((links) => links.map((a) => a.getAttribute("href")!))) seen.add(href.split("#")[0] || "/");
    for (const id of await page.locator("a[href^='#']").evaluateAll((links) => links.map((a) => a.getAttribute("href")!))) await expect(page.locator(id), `${path}${id}`).toHaveCount(1);
  }
  for (const href of seen) expect((await request.get(href)).status(), href).toBeLessThan(400);
});
