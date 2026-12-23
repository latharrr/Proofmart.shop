import "server-only";

import { BALANCE_TOLERANCE, balanceDelta, cellCoordinate, isNewestFirst, readLedger } from "../table-reconstruction";
import type { Marker, MarkerOutcome, VerificationFinding } from "../types";

/**
 * CROSS_PAGE_TOTAL_MISMATCH
 *
 * Category:          Arithmetic
 * Required inputs:   At least two consecutive pages (page N and N+1) each with positioned text forming a
 *                     recognizable Debit/Credit/Balance header row and at least one data row with a parseable
 *                     balance.
 * Detection logic:   Same reconstruction technique as BALANCE_BREAK. For each pair of consecutive pages, checks
 *                     that the last balance row on page N carries forward into the first balance row on page
 *                     N+1: balance[first row of N+1] ≈ balance[last row of N] + credit[first row of N+1] −
 *                     debit[first row of N+1], within a 0.01 tolerance.
 * Severity:          critical
 * Verdict:           FAIL — the document's own numbers don't carry forward across the page break.
 * Evidence:          The last balance cell on page N and the first balance (and debit/credit, if present) cell
 *                     on page N+1, with real coordinates.
 * Coordinates:        Both boundary rows' Balance cells, plus whichever of Debit/Credit the boundary row on
 *                     page N+1 carried.
 * Limitations:
 *   - Only checks pages that are numerically adjacent (N, N+1) — a table split across non-adjacent pages (e.g.
 *     an intervening page of prose) is not checked.
 *   - Same column-header and x-alignment assumptions as BALANCE_BREAK; does not run on a single combined
 *     Amount column.
 *   - A page that starts with its own "Opening balance" row is taken as a fresh start and not compared. A "Brought
 *     forward" row is compared: it has to equal the last balance on page N.
 * False positives:
 *   - A PDF that concatenates two genuinely separate statements/accounts back-to-back (not a real continuation)
 *     will be flagged as if it were one broken ledger — this marker cannot distinguish that case from a real
 *     carry-forward break.
 */
export const crossPageTotalMismatchMarker: Marker = {
  id: "CROSS_PAGE_TOTAL_MISMATCH",
  name: "Cross-page total mismatch",
  category: "Arithmetic",
  description: "Checks that a ledger table's running balance carries forward correctly across a page break.",
  requiredInputs: ["Two consecutive pages, each with a Debit/Credit/Balance table"],
  limitations: [
    "Only checks numerically adjacent page pairs (N, N+1); a table split by an intervening non-table page is not checked.",
    "Same column-header and x-alignment assumptions as BALANCE_BREAK.",
    "A page that starts with its own Opening balance row is taken as a fresh start and not compared with the page before it.",
  ],
  falsePositiveConsiderations: [
    "Two genuinely separate statements/accounts concatenated into one PDF will be flagged as a broken continuation, since this marker can't distinguish that from a real carry-forward break.",
  ],

  run(ctx): MarkerOutcome {
    const { raw } = ctx;
    const segments = readLedger(raw, ctx.document.pages.map((p) => p.page));
    const newestFirst = isNewestFirst(segments);
    const findings: VerificationFinding[] = [];
    let compared = 0;

    for (let i = 1; i < segments.length; i++) {
      const [current, next] = [segments[i - 1], segments[i]];
      if (next.page !== current.page + 1) continue;
      const boundary = [current.rows[current.rows.length - 1], next.rows[0]];
      const [prior, row] = newestFirst ? [boundary[1], boundary[0]] : boundary;
      const delta = balanceDelta(prior, row);
      if (delta === null) continue;
      compared += 1;
      if (Math.abs(delta) <= BALANCE_TOLERANCE) continue;
      findings.push({
        id: `finding-cross-page-total-p${current.page}-p${next.page}`,
        markerId: "CROSS_PAGE_TOTAL_MISMATCH",
        markerName: "Cross-page total mismatch",
        category: "Arithmetic",
        severity: "critical",
        verdict: "FAIL",
        evidence: {
          summary: `Balance carried from page ${prior.page} to page ${row.page} differs by ${formatDelta(delta)}`,
          detail: `page ${prior.page} balance ${formatAmount(prior.balance!)} + ${formatAmount(row.credit!)} − ${formatAmount(row.debit!)} = ${formatAmount(row.balance! - delta)}\npage ${row.page} row shows  ${formatAmount(row.balance!)}`,
          coordinates: [cellCoordinate(raw, prior.page, prior.balanceItem!), cellCoordinate(raw, row.page, row.balanceItem!)],
        },
      });
    }

    if (compared === 0) {
      return { status: "insufficient-data", reason: "No two consecutive pages both had a readable Debit/Credit/Balance table." };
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
