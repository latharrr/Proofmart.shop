import { describe, expect, it } from "vitest";
import { VerificationEngine } from "@/lib/verification/engine";
import { parseAmount, parseLedgerDate } from "@/lib/verification/table-reconstruction";
import type { RawExtraction, TextItem } from "@/lib/pdf/extract";
import type { ProcessedDocument } from "@/lib/pdf/types";

/** Header and row shapes real Indian statements use; amounts are right-aligned like the originals. */
const X = { date: 40, desc: 90, ref: 330, debit: 440, credit: 500, balance: 570 };
type Row = Partial<Record<keyof typeof X, string>>;

function run(pages: Row[][]) {
  const textItems = pages.flatMap((rows, p) =>
    rows.flatMap((row, r) =>
      Object.entries(row).map(([col, text]) => {
        const width = text.length * 4;
        const x = X[col as keyof typeof X];
        const right = ["debit", "credit", "balance"].includes(col);
        return { text, page: p + 1, x: right ? x - width : x, y: 700 - r * 14, width, height: 8, fontSize: 8, font: "F1", itemType: "Text" } as TextItem;
      }),
    ),
  );
  const document = { title: null, hasEncodingIssues: false, pages: pages.map((_, i) => ({ page: i + 1, markdown: "balance", needsOcr: false, hasTable: true })) };
  return new VerificationEngine().run({
    document: document as unknown as ProcessedDocument,
    raw: { textItems, pageSizes: new Map() } as unknown as RawExtraction,
  });
}

const header: Row = { date: "Date", desc: "Narration", ref: "Value Dt", debit: "Withdrawal Amt.", credit: "Deposit Amt.", balance: "Closing Balance" };
const rows: Row[] = [
  { date: "01/04/25", desc: "UPI", ref: "01/04/25", debit: "100.00", balance: "900.00" },
  { date: "02/04/25", desc: "SALARY", ref: "02/04/25", credit: "5,000.00", balance: "5,900.00" },
  { date: "03/04/25", desc: "POS TOTAL ENERGIES", ref: "03/04/25", debit: "400.00", balance: "5,500.00" },
  { date: "04/04/25", desc: "RENT", ref: "04/04/25", debit: "1,500.00", balance: "4,000.00" },
];
const edit = (i: number, patch: Row) => rows.map((r, k) => (k === i ? { ...r, ...patch } : r));

describe("bank statement layouts", () => {
  it("genuine statement is CLEAR; one edited balance is FAIL", () => {
    expect(run([[header, ...rows]]).verdict).toBe("CLEAR");
    expect(run([[header, ...edit(2, { balance: "9,500.00" })]]).verdict).toBe("FAIL");
  });

  it("newest-first order is not a break, but an edit in it still is", () => {
    expect(run([[header, ...[...rows].reverse()]]).verdict).toBe("CLEAR");
    expect(run([[header, ...edit(2, { balance: "9,500.00" }).reverse()]]).findings.filter((f) => f.markerId === "BALANCE_BREAK")).toHaveLength(2);
  });

  it("skips opening and totals rows", () => {
    const opening = { desc: "OPENING BALANCE", balance: "1,000.00" };
    const totals = { desc: "Total", debit: "2,000.00", credit: "5,000.00", balance: "4,000.00" };
    expect(run([[header, opening, ...rows, totals]]).verdict).toBe("CLEAR");
  });

  it("never compares across a balance it could not read", () => {
    expect(run([[header, ...edit(1, { balance: "G9IJ9DGF" })]]).findings).toEqual([]);
  });

  it("checks a continuation page that has no header of its own", () => {
    expect(run([[header, ...rows.slice(0, 2)], rows.slice(2)]).verdict).toBe("CLEAR");
    expect(run([[header, ...rows.slice(0, 2)], edit(2, { balance: "9,500.00" }).slice(2)]).verdict).toBe("FAIL");
  });

  it("is INCONCLUSIVE, never CLEAR, when no balance could be compared", () => {
    expect(run([[{ date: "Date", desc: "Details" }, { date: "01/04/25", desc: "UPI" }, { date: "02/04/25", desc: "UPI" }]]).verdict).toBe("INCONCLUSIVE");
  });

  it("reads Cr/Dr, Rs. and trailing-minus amounts and the common date formats", () => {
    expect(["1,06,739.57(Cr)", "500.00 Dr", "Rs. 1,250.50", "75.00-", "Cr"].map(parseAmount)).toEqual([106739.57, -500, 1250.5, -75, null]);
    const day = Date.UTC(2025, 3, 1);
    for (const text of ["01/04/25", "01-04-2025", "01-Apr-2025", "01 Apr, 2025", "1 Apr 2025"]) expect(parseLedgerDate(text), text).toBe(day);
  });
});
