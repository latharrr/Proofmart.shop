import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runVerify } from "@/lib/api/pipeline";
import { SAMPLE_PAGES, amount } from "@/lib/sample-statement";

/**
 * The home page tells visitors what is wrong with the sample statement, and
 * "Try the sample" runs it live. Both have to match what the engine finds.
 */
describe("the sample statement", () => {
  it("has exactly the four faults the site describes", async () => {
    const pdf = readFileSync(path.join(__dirname, "../../public/sample-statement.pdf"));
    const { document, verification } = await runVerify(pdf, { filename: "sample-statement.pdf", sizeBytes: pdf.length });

    expect(document.pageCount).toBe(SAMPLE_PAGES.length);
    expect(verification.verdict).toBe("FAIL");
    expect(verification.markersSkipped).toEqual([]);
    expect(verification.findings.map((f) => [f.markerId, f.evidence.coordinates.at(-1)?.page]).sort()).toEqual([
      ["BALANCE_BREAK", 1],
      ["CROSS_PAGE_TOTAL_MISMATCH", 3],
      ["DATE_SEQUENCE_ANOMALY", 3],
      ["DUPLICATE_TRANSACTION", 2],
    ]);

    const [opening, salary] = SAMPLE_PAGES[0].rows;
    const sum = verification.findings.find((f) => f.markerId === "BALANCE_BREAK")!.evidence.detail;
    for (const n of [opening.balance, salary.in, opening.balance + salary.in, salary.balance]) expect(sum).toContain(amount(n));
  });
});
