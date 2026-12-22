import "server-only";

import { assignRowToColumns, cellCoordinate, findHeader, groupRowsByY, parseLedgerDate } from "../table-reconstruction";
import type { Marker, MarkerOutcome, VerificationFinding } from "../types";

const DAY_MS = 86_400_000;

/** Year-less dates share one synthetic year, so a fall of most of a year is December turning into January. */
function isEarlier(date: number, prior: number): boolean {
  return date < prior && prior - date < 300 * DAY_MS;
}

/**
 * DATE_SEQUENCE_ANOMALY
 *
 * Category:          Semantic
 * Required inputs:   A page with a table whose header row has a recognizable Date
 *                     column, and at least two rows with parseable dates.
 * Detection logic:   Reconstructs rows from positioned text (same technique as BALANCE_BREAK). Walks the table's
 *                     Date column in reading order and flags any row whose date is earlier than the row before it
 *                     — statement/ledger tables are conventionally listed in non-decreasing chronological order.
 * Severity:          moderate
 * Verdict:           REVIEW — an out-of-order date is worth a second look, not proof of tampering (a genuine
 *                     correction or reordering can produce the same shape).
 * Evidence:          The out-of-order row's date cell and the preceding row's date cell, with real coordinates.
 * Coordinates:        One coordinate per matched date cell.
 * Limitations:
 *   - Only the date formats `parseLedgerDate` supports are recognized. Rows with an
 *     unparseable date are silently skipped, not flagged.
 *   - When no year is present in the cell (e.g. "01 Apr"), a fixed synthetic year is used for comparison — this
 *     only detects ordering *within* the document, not against a real calendar.
 *   - Same column-header and x-alignment assumptions as BALANCE_BREAK.
 * False positives:
 *   - Some statements legitimately group entries by type (all deposits, then all withdrawals) rather than by
 *     strict date — this marker will flag that shape the same as a genuine anomaly.
 */
export const dateSequenceAnomalyMarker: Marker = {
  id: "DATE_SEQUENCE_ANOMALY",
  name: "Date sequence anomaly",
  category: "Semantic",
  description: "Flags rows in a reconstructed ledger table whose date breaks the oldest-first or newest-first order of the rest.",
  requiredInputs: ["positioned text with a Date header and parseable date cells"],
  limitations: [
    "Recognizes DD Mon[ YYYY], YYYY-MM-DD and DD/MM/YYYY (also with - or ., and two-digit years) — other formats are skipped, not flagged.",
    "Year-less dates (e.g. \"01 Apr\") use a synthetic year for comparison — only relative ordering is checked.",
    "Same column-alignment assumptions as BALANCE_BREAK.",
  ],
  falsePositiveConsiderations: [
    "Statements grouped by transaction type rather than strict date order will be flagged the same as a genuine anomaly.",
  ],

  run(ctx): MarkerOutcome {
    const { raw } = ctx;
    const findings: VerificationFinding[] = [];
    let anyPageUsable = false;

    for (const { page } of ctx.document.pages) {
      const rows = groupRowsByY(raw.textItems, page);
      const headerRowIndex = rows.findIndex((_, i) => findHeader(rows, i, ["date"]) !== null);
      if (headerRowIndex === -1) continue;
      const columns = findHeader(rows, headerRowIndex, ["date"])!;

      const dates = rows.slice(headerRowIndex + 1).flatMap((row) => {
        const item = assignRowToColumns(row, columns).get("date");
        const date = item ? parseLedgerDate(item.text) : null;
        return item && date !== null ? [{ item, date }] : [];
      });
      if (dates.length < 2) continue;
      anyPageUsable = true;

      // Statements run oldest-first or newest-first; whichever leaves fewer rows out of place is this one's order.
      const outOfOrder = (list: typeof dates) => list.flatMap((d, i) => (i > 0 && isEarlier(d.date, list[i - 1].date) ? [i] : []));
      const reversed = [...dates].reverse();
      const newestFirst = outOfOrder(reversed).length < outOfOrder(dates).length;
      const ordered = newestFirst ? reversed : dates;

      outOfOrder(ordered).forEach((i, n) => {
        const [row, prior] = [ordered[i].item, ordered[i - 1].item];
        findings.push({
          id: `finding-date-sequence-p${page}-${n + 1}`,
          markerId: "DATE_SEQUENCE_ANOMALY",
          markerName: "Date sequence anomaly",
          category: "Semantic",
          severity: "moderate",
          verdict: "REVIEW",
          evidence: {
            summary: `Row date "${row.text.trim()}" is out of order next to "${prior.text.trim()}"`,
            detail: `The rest of this table runs ${newestFirst ? "newest to oldest" : "oldest to newest"}. The row dated ${row.text.trim()} breaks that order beside the row dated ${prior.text.trim()}.`,
            coordinates: [cellCoordinate(raw, page, row), cellCoordinate(raw, page, prior)],
          },
        });
      });
    }

    if (!anyPageUsable) {
      return { status: "insufficient-data", reason: "No table with a recognizable Date column and at least two parseable dates was found." };
    }
    return { status: "applicable", findings };
  },
};
