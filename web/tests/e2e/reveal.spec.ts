import { expect, test } from "@playwright/test";

// Account pages stream in behind loading.tsx, so their cards reach the DOM after the motion layer's first scan.
for (const path of ["/", "/login"]) {
  test(`a card added to ${path} after load becomes visible`, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      const card = document.createElement("div");
      card.id = "late-card";
      card.dataset.reveal = "";
      card.textContent = "late";
      card.style.cssText = "position:fixed;top:40%;left:0";
      document.body.append(card);
    });
    await expect(page.locator("#late-card")).toHaveCSS("opacity", "1");
  });
}

test("a card in the bottom strip of a short page becomes visible", async ({ page }) => {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const card = document.createElement("div");
    card.id = "low-card";
    card.dataset.reveal = "";
    card.textContent = "low";
    card.style.cssText = "position:fixed;bottom:0;left:0";
    document.body.append(card);
  });
  await expect(page.locator("#low-card")).toHaveCSS("opacity", "1");
});
