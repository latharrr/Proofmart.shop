import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runVerify } from "@/lib/api/pipeline";
import { CHECKS, answer, explain, places } from "@/lib/plain";
import { MARKER_REGISTRY } from "@/lib/verification/registry";
import type { VerificationFinding } from "@/lib/verification/types";

/** Runs on the engine's own output, so rewording a marker can't silently drop a report back to raw text. */
describe("plain-language findings", () => {
  it("names every marker in the registry", () => {
    expect(Object.keys(CHECKS).sort()).toEqual(MARKER_REGISTRY.map((m) => m.id).sort());
  });

  it("explains each fault in the sample statement", async () => {
    const pdf = readFileSync(path.join(__dirname, "../../public/sample-statement.pdf"));
    const { verification } = await runVerify(pdf, { filename: "sample-statement.pdf", sizeBytes: pdf.length });
    const said = Object.fromEntries(verification.findings.map((f) => [f.markerId, explain(f)]));

    expect(said.BALANCE_BREAK.title).toBe("This balance is 36,000.00 too low");
    expect(said.BALANCE_BREAK.sum).toEqual({ before: "12,640.00", in: "84,000.00", out: "0.00", expected: "96,640.00", printed: "60,640.00" });
    expect(said.CROSS_PAGE_TOTAL_MISMATCH.title).toBe("Page 3 doesn’t follow page 2");
    expect(said.CROSS_PAGE_TOTAL_MISMATCH.means).toContain("4,000.00 too high");
    expect(said.DUPLICATE_TRANSACTION.title).toBe("2,500.00 on 07 Oct appears twice");
    expect(said.DATE_SEQUENCE_ANOMALY.title).toBe("12 Nov comes after 18 Nov");
  });

  it("falls back to the engine's words for a finding it doesn't know", () => {
    const finding = { markerId: "NEW_MARKER", category: "Semantic", evidence: { summary: "Something new", detail: "Its detail", coordinates: [] } } as unknown as VerificationFinding;
    expect(explain(finding)).toEqual({ title: "Something new", means: "Its detail", sum: null, flag: "Look here" });
  });

  it("answers the question in the headline", async () => {
    const pdf = readFileSync(path.join(__dirname, "../../public/sample-statement.pdf"));
    const { verification } = await runVerify(pdf, { filename: "sample-statement.pdf", sizeBytes: pdf.length });
    expect(answer(verification, 3)).toEqual({ head: "No, it doesn’t add up.", why: "Two balances don’t follow from the numbers before them. Two other things need a look." });

    const clean = { verdict: "CLEAR" as const, findings: [], markersRun: ["BALANCE_BREAK", "OCR_LOW_CONFIDENCE"] };
    expect(answer(clean, 1).head).toBe("Yes, it adds up.");
    // Two pages that were never compared must not read as a clean yes.
    expect(answer(clean, 2)).toMatchObject({ head: "Each page adds up.", why: expect.stringContaining("couldn’t compare one page with the next") });
  });

  it("never says a file adds up when there were no balances to add", () => {
    const noBalances = { verdict: "INCONCLUSIVE" as const, findings: [], markersRun: ["OCR_LOW_CONFIDENCE", "ENCODING_ANOMALY"] };
    expect(answer(noBalances, 1).head).toBe("We couldn’t add this one up.");
    expect(answer({ ...noBalances, verdict: "REVIEW" }, 1).why).not.toContain("follows from");
  });

  it("points at the row a finding is about, and at the figures behind it", async () => {
    const pdf = readFileSync(path.join(__dirname, "../../public/sample-statement.pdf"));
    const { verification } = await runVerify(pdf, { filename: "sample-statement.pdf", sizeBytes: pdf.length });
    const at = Object.fromEntries(verification.findings.map((f) => [f.markerId, places(f)]));
    expect(at.BALANCE_BREAK).toMatchObject({ rows: [{ page: 1 }], parts: [{ page: 1 }, { page: 1 }] });
    expect(at.CROSS_PAGE_TOTAL_MISMATCH).toMatchObject({ rows: [{ page: 3 }], parts: [{ page: 2 }] });
    expect(at.DUPLICATE_TRANSACTION.rows).toHaveLength(2);
  });
});
