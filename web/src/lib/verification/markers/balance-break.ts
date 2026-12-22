import "server-only";

import { BALANCE_TOLERANCE, balanceDelta, cellCoordinate, isNewestFirst, readLedger } from "../table-reconstruction";
import type { Marker, MarkerOutcome, VerificationFinding } from "../types";

/**
 * BALANCE_BREAK
 *
 * Category:          Arithmetic
 * Required inputs:   A page with a table whose header row has *both* Debit and Credit
 *                     columns (by exact header text — see limitations) plus a Balance column, and positioned text
 *                     for its data rows.
 * Detection logic:   Reconstructs rows/columns directly from real positioned text (not pdf-inspector's markdown
 *                     table formatting — that path was found to drop empty cells and misdetect headers as headings
 *                     during development, so it isn't trustworthy evidence). For each row after the first,
 *                     checks balance[i] ≈ balance[i-1] + credit[i] - debit[i], within a 0.01 tolerance.
 * Severity:          critical
 * Verdict:           FAIL — a real, structurally-detected arithmetic inconsistency in the document's own numbers.
 * Evidence:          The specific rows' Balance/Debit/Credit cells, with real coordinates on the page.
 * Coordinates:        The current row's Balance cell, the prior row's Balance cell, and whichever of Debit/Credit
 *                     carried a value — all real, located by exact text match against positioned text items.
 * Limitations:
 *   - Column headers are matched by exact keyword ("Date", "Debit", "Credit", "Balance", or common synonyms) —
 *     tables using different column names won't be recognized.
 *   - Assumes columns are vertically aligned by x-position (typical of tabular statements); ragged or
 *     non-grid-aligned layouts can misassign cells to the wrong column.
 *   - A row with neither a Debit nor a Credit value (e.g. an opening-balance row) is used only to seed the
 *     running balance, never itself checked or flagged.
 *   - Does not run on documents with a single combined "Amount" column instead of separate Debit/Credit —
 *     the sign of a single amount value can't be inferred reliably enough to avoid false positives.
 * False positives:
 *   - A table that merely LOOKS like a ledger (same header words, unrelated numbers) would be checked the same
 *     way — this marker verifies internal arithmetic consistency, not that the table is actually a bank statement.
 *   - Multi-currency statements mixing symbols on the same page could parse incorrectly if amounts aren't
 *     annotated with a recognizable format.
 */
export const balanceBreakMarker: Marker = {
  id: "BALANCE_BREAK",
  name: "Balance break",
  category: "Arithmetic",
  description: "Checks running-balance continuity (balance = prior balance + credit − debit) in a reconstructed ledger table.",
  requiredInputs: ["positioned text with Date/Debit/Credit/Balance headers"],
  limitations: [
    "Column headers must match a known keyword (Date, Debit/Withdrawal, Credit/Deposit, Balance) — unrecognized header text means the table is skipped.",
    "Assumes vertically-aligned columns by x-position; ragged layouts can misassign cells.",
    "Does not run against a single combined Amount column — sign can't be inferred reliably.",
  ],
  falsePositiveConsiderations: [
    "Verifies internal arithmetic only — a table with the right headers but unrelated numbers is checked the same way as a real ledger.",
    "Mixed-currency amounts on one page could parse incorrectly.",
  ],

  run(ctx): MarkerOutcome {
    const { raw } = ctx;
    const segments = readLedger(raw, ctx.document.pages.map((p) => p.page));
    const newestFirst = isNewestFirst(segments);
    const findings: VerificationFinding[] = [];
    let compared = 0;

    for (const { page, rows } of segments) {
      const ordered = newestFirst ? [...rows].reverse() : rows;
      for (let i = 1; i < ordered.length; i++) {
        const [prior, row] = [ordered[i - 1], ordered[i]];
        const delta = balanceDelta(prior, row);
        if (delta === null) continue;
        compared += 1;
        if (Math.abs(delta) <= BALANCE_TOLERANCE) continue;
        const cells = [row.balanceItem, prior.balanceItem, row.movementItem].filter((cell) => cell !== undefined);
        findings.push({
          id: `finding-balance-break-p${page}-${findings.length + 1}`,
          markerId: "BALANCE_BREAK",
          markerName: "Balance break",
          category: "Arithmetic",
          severity: "critical",
          verdict: "FAIL",
          evidence: {
            summary: `Running balance differs from prior + credit − debit by ${formatDelta(delta)}`,
            detail: `${formatAmount(prior.balance!)} + ${formatAmount(row.credit!)} − ${formatAmount(row.debit!)} = ${formatAmount(row.balance! - delta)}\ndocument shows           ${formatAmount(row.balance!)}`,
            coordinates: cells.map((cell) => cellCoordinate(raw, page, cell)),
          },
        });
      }
    }

    if (compared === 0) {
      return { status: "insufficient-data", reason: "No Debit/Credit/Balance table with two consecutive readable rows was found." };
    }
    return { status: "applicable", findings };
  },
};

function formatAmount(n: number): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDelta(n: number): string {
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  return `${sign}${formatAmount(Math.abs(n))}`;
}
