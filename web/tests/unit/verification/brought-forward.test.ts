import { expect, it, vi } from "vitest";
import { runVerify } from "@/lib/api/pipeline";
import { buildTwoPageLedgerPdf, type LedgerRow } from "../../fixtures/build";

vi.mock("server-only", () => ({}));

/** Page 1 closes at 12,000. Page 2 starts from `start` and adds up on its own, so only the join can give it away. */
async function check(label: string, start: number, newestFirst = false) {
  const money = (n: number) => n.toFixed(2);
  const page1: LedgerRow[] = [
    { date: "01 Apr", desc: "Opening balance", balance: "10000.00" },
    { date: "02 Apr", desc: "Salary", credit: "5000.00", balance: "15000.00" },
    { date: "03 Apr", desc: "Rent", debit: "3000.00", balance: "12000.00" },
  ];
  const page2: LedgerRow[] = [
    { date: "03 Apr", desc: label, balance: money(start) },
    { date: "04 Apr", desc: "Groceries", debit: "1000.00", balance: money(start - 1000) },
    { date: "05 Apr", desc: "Refund", credit: "500.00", balance: money(start - 500) },
  ];
  const pages = newestFirst ? ([[...page2].reverse(), [...page1].reverse()] as const) : ([page1, page2] as const);
  const pdf = await buildTwoPageLedgerPdf("Statement", pages[0], pages[1]);
  const { verification } = await runVerify(pdf, { filename: "s.pdf", sizeBytes: pdf.length });
  return { verdict: verification.verdict, found: verification.findings.map((f) => f.markerId), compared: verification.markersRun.includes("CROSS_PAGE_TOTAL_MISMATCH") };
}

const FAILED = { verdict: "FAIL", found: ["CROSS_PAGE_TOTAL_MISMATCH"], compared: true };
const CLEARED = { verdict: "CLEAR", found: [], compared: true };

it.each(["Brought forward", "BALANCE B/F", "Balance B/Fwd", "Opening balance brought forward"])("%s: passes when it matches the last page, fails when it was raised", async (label) => {
  expect(await check(label, 12_000)).toEqual(CLEARED);
  expect(await check(label, 62_000)).toEqual(FAILED);
});

it("does the same when the newest rows come first", async () => {
  expect(await check("Brought forward", 12_000, true)).toEqual(CLEARED);
  expect(await check("Brought forward", 62_000, true)).toEqual(FAILED);
});

it("leaves a page with its own opening balance uncompared", async () => {
  expect(await check("Opening balance", 62_000)).toEqual({ verdict: "CLEAR", found: [], compared: false });
});
