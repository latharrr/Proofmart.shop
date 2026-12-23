import "server-only";

import { FALLBACK_PAGE_SIZE, type RawExtraction, type TextItem } from "@/lib/pdf/extract";
import { textItemRect, textItemWidth } from "@/lib/pdf/normalize";
import type { Coordinate } from "./types";

/**
 * Reconstructs table rows/columns directly from pdf-inspector's positioned
 * text items — NOT from `extractPagesMarkdown`'s table formatting, which
 * was empirically found to drop empty cells and misdetect header rows as
 * headings on a synthetic 4-column table during development. Positioned
 * text items, by contrast, come back as one clean, precisely-located item
 * per cell (verified against a hand-built statement fixture: every cell
 * landed at exactly the x/y it was drawn at, nothing merged or dropped).
 *
 * This is a bounded heuristic, not general table extraction: it assumes
 * columns are vertically aligned by x-position, which holds for typical
 * tabular financial statements but not for freeform or ragged layouts.
 */

export interface ReconstructedRow {
  y: number; // native (bottom-left-origin) y of the row band, for internal ordering only
  items: TextItem[]; // left-to-right
}

/** Groups a page's text items into rows by y-proximity, then sorts each row left-to-right by x. Rows are returned top-to-bottom (reading order). */
export function groupRowsByY(items: TextItem[], page: number, yTolerance = 3): ReconstructedRow[] {
  const pageItems = items.filter((i) => i.page === page && i.itemType === "Text" && i.text.trim().length > 0);
  const rows: ReconstructedRow[] = [];
  // Native PDF space: higher y = closer to the top. Sort descending so we walk the page top-to-bottom.
  const sorted = [...pageItems].sort((a, b) => b.y - a.y);
  for (const item of sorted) {
    const row = rows.find((r) => Math.abs(r.y - item.y) <= yTolerance);
    if (row) row.items.push(item);
    else rows.push({ y: item.y, items: [item] });
  }
  for (const row of rows) row.items.sort((a, b) => a.x - b.x);
  return rows;
}

export interface ColumnSpec {
  name: string;
  pattern: RegExp;
}

export interface DetectedColumn {
  name: string;
  x: number;
  headerItem: TextItem;
}

/** Finds one header item per column spec within a candidate header row — the row most likely to be the table's header, matched by keyword. */
export function detectColumns(row: ReconstructedRow, specs: ColumnSpec[]): DetectedColumn[] {
  const detected: DetectedColumn[] = [];
  for (const spec of specs) {
    const item = row.items.find((i) => spec.pattern.test(i.text.trim()));
    if (item) detected.push({ name: spec.name, x: item.x, headerItem: item });
  }
  return detected;
}

/** Left, centre and right edge of a text run, so a header matches its cells however the column is aligned. */
function edges(item: TextItem): [number, number, number] {
  const width = textItemWidth(item);
  return [item.x, item.x + width / 2, item.x + width];
}

/** Assigns each item in a data row to its nearest detected column; the closest item wins a contested column. */
export function assignRowToColumns(row: ReconstructedRow, columns: DetectedColumn[]): Map<string, TextItem> {
  const best = new Map<string, { item: TextItem; dist: number }>();
  for (const item of row.items) {
    const at = edges(item);
    let nearest: DetectedColumn | null = null;
    let nearestDist = Infinity;
    for (const col of columns) {
      const dist = Math.min(...edges(col.headerItem).map((edge, i) => Math.abs(edge - at[i])));
      if (dist < nearestDist) {
        nearest = col;
        nearestDist = dist;
      }
    }
    // Guard against a stray item far from every known column (e.g. a page
    // footer caught in the same y-band) being force-assigned somewhere wrong.
    if (!nearest || nearestDist > 60) continue;
    const current = best.get(nearest.name);
    if (!current || nearestDist < current.dist) best.set(nearest.name, { item, dist: nearestDist });
  }
  return new Map([...best].map(([name, { item }]) => [name, item]));
}

const UNIT = String.raw`[\s.]*(?:amt|amount)?[\s.]*(?:\([^)]*\)?)?$`;

/** Header wording for the columns every ledger marker reads. Anchored, so a narration cell can't match. */
export const LEDGER_COLUMNS: ColumnSpec[] = [
  { name: "date", pattern: /^((txn|tran|trans|transaction|post|posting|value)\.?\s*)?date$/i },
  { name: "debit", pattern: new RegExp(`^(?:debit|withdrawal)s?${UNIT}`, "i") },
  { name: "credit", pattern: new RegExp(`^(?:credit|deposit)s?${UNIT}`, "i") },
  { name: "balance", pattern: new RegExp(`^(?:(?:closing|running|available)\\s+)?balance${UNIT}`, "i") },
];

/**
 * The header starting at `rows[i]`, or null when a required column is missing.
 * Every other header cell comes back as an unnamed column, so a branch code or
 * value date is matched to its own column instead of the nearest amount.
 */
export function findHeader(rows: ReconstructedRow[], i: number, required: string[]): DetectedColumn[] | null {
  const next = rows[i + 1];
  // A narrow column wraps its header ("Closing" over "Balance") onto a second, digit-free line.
  const wraps = next && rows[i].y - next.y <= 12 && !next.items.some((item) => /\d/.test(item.text));
  const items = wraps ? [...rows[i].items, ...next.items] : rows[i].items;
  const named = detectColumns({ y: rows[i].y, items }, LEDGER_COLUMNS);
  if (!required.every((name) => named.some((c) => c.name === name))) return null;
  // "Amt." under "Withdrawal" belongs to that column, so it must not compete with it.
  const overlaps = (a: TextItem, b: TextItem) => edges(a)[0] < edges(b)[2] && edges(b)[0] < edges(a)[2];
  const others = items.filter((item) => !named.some((c) => overlaps(c.headerItem, item)));
  return [...named, ...others.map((item, n) => ({ name: `other-${n}`, x: item.x, headerItem: item }))];
}

const SIDE = /\(?\s*(cr|dr)\.?\s*\)?$/i;

/** Parses a currency-formatted cell: strips symbols/commas/whitespace; parentheses, a trailing minus or a "Dr" suffix mean negative. Empty/unparseable returns null — never coerced to 0, so "blank" stays distinguishable from "zero". */
export function parseAmount(raw: string): number | null {
  let text = raw.trim().replace(/[\u2212\u2013]/g, "-");
  const side = SIDE.exec(text);
  if (side) text = text.slice(0, side.index).trim();
  const negative = /^\(.*\)$/.test(text) || /\d-$/.test(text);
  const cleaned = text.replace(/^(inr|rs\.?)\s*/i, "").replace(/-$/, "").replace(/[()₹$£€,\s]/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number.parseFloat(cleaned);
  return negative !== (side?.[1].toLowerCase() === "dr") ? -value : value;
}

/** A Debit/Credit cell: blank or filler is 0, text that isn't an amount is null (unreadable). The Cr/Dr suffix only repeats the column. */
export function parseMovement(item: TextItem | undefined): number | null {
  if (!item || /^(nil|n\/?a|[\s\-–—.·]*)$/i.test(item.text.trim())) return 0;
  return parseAmount(item.text.trim().replace(SIDE, ""));
}

export interface LedgerRow {
  page: number;
  balanceItem?: TextItem;
  movementItem?: TextItem;
  /** null when a dated row has no readable balance: it stays in the list so its neighbours are never compared across it. */
  balance: number | null;
  /** null when a movement cell held text that isn't an amount: the row can't be checked. */
  debit: number | null;
  credit: number | null;
  /** Opening-balance row: a fresh start, so it is never compared. "Brought forward" is not one: it claims the previous balance and must match it. */
  seeds: boolean;
}

/** Every Debit/Credit/Balance table on the given pages, one segment per header. A page with no header continues the previous page's table, dated rows only. */
export function readLedger(raw: RawExtraction, pages: number[]): { page: number; rows: LedgerRow[] }[] {
  const segments: { page: number; rows: LedgerRow[] }[] = [];
  let columns: DetectedColumn[] | null = null;
  for (const page of pages) {
    const rows = groupRowsByY(raw.textItems, page);
    let segment: { page: number; rows: LedgerRow[] } = { page, rows: [] };
    segments.push(segment);
    let ownHeader = false;
    for (let i = 0; i < rows.length; i++) {
      const header = findHeader(rows, i, ["debit", "credit", "balance"]);
      if (header) {
        columns = header;
        ownHeader = true;
        segment = { page, rows: [] };
        segments.push(segment);
        continue;
      }
      if (!columns) continue;
      const text = rows[i].items.map((item) => item.text).join(" ");
      const dated = rows[i].items.some((item) => parseLedgerDate(item.text) !== null);
      if (!dated && (!ownHeader || /\btotals?\b/i.test(text))) continue;
      const cells = assignRowToColumns(rows[i], columns);
      const balanceItem = cells.get("balance");
      const balance = balanceItem ? parseAmount(balanceItem.text) : null;
      if (balance === null && !dated) continue;
      const debit = parseMovement(cells.get("debit"));
      const credit = parseMovement(cells.get("credit"));
      segment.rows.push({
        page,
        balanceItem,
        movementItem: credit ? cells.get("credit") : cells.get("debit"),
        balance,
        debit,
        credit,
        seeds: debit === 0 && credit === 0 && /\bopening\b/i.test(text) && !/\b(brought|b\/f)/i.test(text),
      });
    }
  }
  return segments.filter((s) => s.rows.some((row) => row.balance !== null));
}

/** How far `row`'s balance is from prior + credit − debit, to the paisa; null when the row can't be checked. */
export function balanceDelta(prior: LedgerRow, row: LedgerRow): number | null {
  if (prior.balance === null || row.balance === null) return null;
  if (row.seeds || row.debit === null || row.credit === null) return null;
  return Math.round((row.balance - (prior.balance + row.credit - row.debit)) * 100) / 100;
}

export const BALANCE_TOLERANCE = 0.01;

/** Many banks list the latest transaction first. The real direction is the one in which fewer balances break. */
export function isNewestFirst(segments: { rows: LedgerRow[] }[]): boolean {
  const breaks = (rows: LedgerRow[]) =>
    rows.slice(1).filter((row, i) => Math.abs(balanceDelta(rows[i], row) ?? 0) > BALANCE_TOLERANCE).length;
  const total = (reverse: boolean) => segments.reduce((n, s) => n + breaks(reverse ? [...s.rows].reverse() : s.rows), 0);
  return total(true) < total(false);
}

export function cellCoordinate(raw: RawExtraction, page: number, item: TextItem): Coordinate {
  const pageHeight = (raw.pageSizes.get(page) ?? FALLBACK_PAGE_SIZE).heightPt;
  return { page, rect: textItemRect(item, pageHeight) };
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

const fullYear = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));

/**
 * Parses a statement-style date cell into a comparable numeric key (ms since
 * epoch). Supports the formats real bank/statement tables actually use:
 * `DD Mon[ YYYY]` (e.g. "01 Apr", "01-Apr-2024", "01 Apr, 24"), `YYYY-MM-DD`,
 * and `DD/MM/YYYY` (also `-` or `.`, and two-digit years). When no year is present, a fixed synthetic year is used —
 * fine for checking relative (within-document) ordering, meaningless as an
 * absolute date. Unrecognized formats return `null` and are skipped by
 * callers rather than guessed at.
 */
export function parseLedgerDate(raw: string): number | null {
  const trimmed = raw.trim();

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return Date.UTC(Number(y), Number(m) - 1, Number(d));
  }

  const slashMatch = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/.exec(trimmed);
  if (slashMatch) {
    const [, d, m, y] = slashMatch;
    const day = Number(d);
    const month = Number(m);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return Date.UTC(fullYear(y), month - 1, day);
  }

  const dayMonthMatch = /^(\d{1,2})[\s-]+([A-Za-z]{3,})\.?,?(?:[\s-]+(\d{4}|\d{2}))?$/.exec(trimmed);
  if (dayMonthMatch) {
    const [, d, monthName, y] = dayMonthMatch;
    const month = MONTHS[monthName.slice(0, 3).toLowerCase()];
    if (month === undefined) return null;
    const day = Number(d);
    if (day < 1 || day > 31) return null;
    return Date.UTC(y ? fullYear(y) : 2000, month, day);
  }

  return null;
}
