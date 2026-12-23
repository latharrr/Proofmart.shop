import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { arithmeticInconsistencyPdf, cleanStatementPdf, crossPageTotalMismatchPdf, duplicateTransactionPdf, emptyBytes, malformedPdfBytes, multiPagePdf } from "../fixtures/build";
import { choose, collectConsoleErrors, expectAnswer, resetAnonRateLimit } from "./helpers";

test.beforeEach(resetAnonRateLimit);

test("a changed balance is found, explained and marked where it is on the page", async ({ page }) => {
  const errors = collectConsoleErrors(page);
  const inspected = page.waitForResponse((r) => r.url().includes("/api/inspect") && r.request().method() === "POST");
  await choose(page, await arithmeticInconsistencyPdf(), "break.pdf");
  await expectAnswer(page, "No, it doesn’t add up.");

  const finding = page.locator("button[aria-expanded]", { hasText: /This balance is .* too (high|low)/ });
  await expect(finding).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Should be")).toBeVisible();

  // The mark has to sit on the row the engine pointed at, at any size.
  const { verification } = await (await inspected).json();
  const { rect } = verification.findings.find((f: { markerId: string }) => f.markerId === "BALANCE_BREAK").evidence.coordinates[0];
  const middle = (rect.y + rect.h / 2) / 792;
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 900, height: 700 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    const [strip, sheet] = await Promise.all([page.locator(".strip").first().boundingBox(), page.locator(".pg").first().boundingBox()]);
    expect(Math.abs((strip!.y + strip!.height / 2 - sheet!.y) / sheet!.height - middle), `at ${viewport.width}px`).toBeLessThan(0.01);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test("with reduced motion, the recount sheet still clears the page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await choose(page, await arithmeticInconsistencyPdf(), "break.pdf");
  await expectAnswer(page, "No, it doesn’t add up.");
  await expect(page.locator(".over").first()).toHaveCSS("opacity", "0");
});

test("the worst finding opens itself, and its mark on the page opens it again", async ({ page }) => {
  await choose(page, await crossPageTotalMismatchPdf(), "pages.pdf");
  await expectAnswer(page, "No, it doesn’t add up.");
  const finding = page.locator("button[aria-expanded]", { hasText: "Page 2 doesn’t follow page 1" });
  await expect(finding).toHaveAttribute("aria-expanded", "true");
  await finding.click();
  await expect(finding).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Page 2 doesn’t follow page 1" }).and(page.locator(".flag")).first().click();
  await expect(finding).toHaveAttribute("aria-expanded", "true");
});

for (const [name, build, answer] of [
  ["a statement that adds up", cleanStatementPdf, "Yes, it adds up."],
  ["a repeated row", duplicateTransactionPdf, "It adds up, but take a look."],
  ["a file with no balances in it", () => multiPagePdf(5), "We couldn’t add this one up."],
] as const) {
  test(`${name}: ${answer}`, async ({ page }) => {
    await choose(page, await build(), "statement.pdf");
    await expectAnswer(page, answer);
    await page.getByRole("button", { name: "Check another" }).click();
    await expectAnswer(page, "Drop a bank statement here.");
  });
}

for (const [name, bytes, type, answer] of [
  ["notes.txt", Buffer.from("just some text"), "text/plain", "That isn’t a PDF."],
  ["empty.pdf", emptyBytes(), "application/pdf", "That file is empty."],
  ["broken.pdf", malformedPdfBytes(), "application/pdf", "We couldn’t open this file."],
] as const) {
  test(`${name} is turned away before it leaves the browser`, async ({ page }) => {
    let sent = false;
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().includes("/api/inspect")) sent = true;
    });
    await choose(page, bytes, name, type);
    await expectAnswer(page, answer);
    await expect(page.getByLabel("Choose a PDF")).toBeAttached();
    expect(sent).toBe(false);
  });
}

test("a scanned page is read with OCR", async ({ page, context }) => {
  const paper = await context.newPage();
  await paper.setViewportSize({ width: 850, height: 300 });
  await paper.setContent(`<body style="margin:0;background:#fff"><p style="margin:20px;font:32px sans-serif">BALANCE 91710.00</p>`);
  const png = await paper.screenshot();
  await paper.close();
  const doc = await PDFDocument.create();
  doc.addPage([612, 792]).drawImage(await doc.embedPng(png), { x: 0, y: 576, width: 612, height: 216 });

  const inspected = page.waitForResponse((r) => r.url().includes("/api/inspect") && r.request().method() === "POST");
  await choose(page, Buffer.from(await doc.save()), "scan.pdf");
  await expectAnswer(page, "We couldn’t add this one up.");
  expect(await (await inspected).text()).toContain("91710.00");
});
