import type { Coordinate, VerificationFinding, VerificationResult, Verdict } from "@/lib/verification/types";

/**
 * The engine speaks to developers (BALANCE_BREAK, FAIL, prior + credit − debit).
 * This is the only place that turns it into words for the person reading a
 * statement. The API, webhooks and signed PDF keep the engine's own codes.
 */

export const VERDICT: Record<Verdict, { sign: string; label: string }> = {
  FAIL: { sign: "≠", label: "Doesn’t add up" },
  REVIEW: { sign: "?", label: "Needs a look" },
  CLEAR: { sign: "=", label: "Adds up" },
  INCONCLUSIVE: { sign: "–", label: "Couldn’t check" },
};

/** Keyed by marker id, in the order a person would ask. Anything missing falls back to the registry's own name. */
export const CHECKS: Record<string, { name: string; asks: string; skipped: string }> = {
  BALANCE_BREAK: { name: "Running balance", asks: "Does every balance follow from the one above it?", skipped: "We found no balance column we could read." },
  CROSS_PAGE_TOTAL_MISMATCH: { name: "Page to page", asks: "Does each page pick up where the last one ended?", skipped: "We couldn’t line up the end of one page with the start of the next." },
  DATE_SEQUENCE_ANOMALY: { name: "Date order", asks: "Do the dates run in order?", skipped: "We found no dates to compare." },
  DUPLICATE_TRANSACTION: { name: "Repeated rows", asks: "Is any payment printed twice on the same day?", skipped: "We found no rows with both a date and an amount." },
  OCR_LOW_CONFIDENCE: { name: "Readable pages", asks: "Does every page have text we can rely on?", skipped: "The file has no pages." },
  ENCODING_ANOMALY: { name: "Clean text", asks: "Does the text in the file decode properly?", skipped: "The file doesn’t say how its text is stored." },
};

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const count = (n: number) => WORDS[n] ?? n.toLocaleString("en-IN");

/** The report's opening line, answering "does this bank statement add up?" */
export function answer({ verdict, findings, markersRun }: Pick<VerificationResult, "verdict" | "findings" | "markersRun">, pageCount: number): { head: string; why: string } {
  const added = markersRun.includes("BALANCE_BREAK");
  const wrong = findings.filter((f) => f.verdict === "FAIL").length;
  const looks = findings.length - wrong;
  const look = looks ? ` ${count(looks)} ${wrong ? "other " : ""}${looks === 1 ? "thing needs" : "things need"} a look.` : "";

  // The engine can clear a file without comparing its pages, e.g. when each one starts with its own "Opening balance" row.
  const apart = pageCount > 1 && !markersRun.includes("CROSS_PAGE_TOTAL_MISMATCH");
  const joins = apart ? " We couldn’t compare one page with the next, so check that each page starts on the balance the last one ended with." : "";

  if (verdict === "FAIL") {
    return { head: "No, it doesn’t add up.", why: `${count(wrong)} ${wrong === 1 ? "balance doesn’t" : "balances don’t"} follow from the numbers before ${wrong === 1 ? "it" : "them"}.${look}` };
  }
  if (!added) return { head: "We couldn’t add this one up.", why: `We found no table of balances we could read. That happens with photos of statements, and with files that aren’t bank statements.${look}` };
  if (verdict === "REVIEW") return { head: "It adds up, but take a look.", why: `Every balance we could read follows from the one above it.${look}${joins}` };
  return { head: apart ? "Each page adds up." : "Yes, it adds up.", why: `Every balance follows from the one above it, and nothing else looked off.${joins}` };
}

/** The five figures behind an arithmetic finding: before + in − out = expected, against what was printed. */
export interface Sum {
  before: string;
  in: string;
  out: string;
  expected: string;
  printed: string;
}

const FIGURE = /-?[\d,]+\.\d{2}/g;
const value = (figure: string) => Number(figure.replace(/,/g, ""));
const money = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Reads the sum back out of an arithmetic finding's evidence, or null when it isn't one. */
export function readSum(finding: VerificationFinding): Sum | null {
  if (finding.category !== "Arithmetic") return null;
  const figures = finding.evidence.detail.match(FIGURE);
  if (figures?.length !== 5) return null;
  const [before, came, went, expected, printed] = figures;
  return { before, in: came, out: went, expected, printed };
}

export interface Plain {
  title: string;
  means: string;
  sum: Sum | null;
  /** A word or a figure short enough for the flag on the page. */
  flag: string;
}

/** One finding as a headline a person can act on, and what it may mean. */
export function explain(finding: VerificationFinding): Plain {
  const { summary, detail, coordinates } = finding.evidence;
  const sum = readSum(finding);
  const gap = sum ? value(sum.printed) - value(sum.expected) : 0;
  const off = `${money(Math.abs(gap))} too ${gap > 0 ? "high" : "low"}`;

  switch (finding.markerId) {
    case "BALANCE_BREAK":
      if (sum) return { title: `This balance is ${off}`, means: "A number may have been changed, or a row may be missing. Check it against the page.", sum, flag: sum.expected };
      break;
    case "CROSS_PAGE_TOTAL_MISMATCH":
      if (sum) {
        const [from, to] = [coordinates[0]?.page, coordinates[1]?.page];
        return { title: `Page ${to} doesn’t follow page ${from}`, means: `Its first balance is ${off}. A page may be missing, or a balance may have been changed.`, sum, flag: sum.expected };
      }
      break;
    case "DUPLICATE_TRANSACTION": {
      const found = /^(\d+) transactions share date (.+) and amount (-?[\d.]+)$/.exec(summary);
      if (found) {
        const times = found[1] === "2" ? "twice" : `${found[1]} times`;
        return {
          title: `${money(Number(found[3]))} on ${found[2]} appears ${times}`,
          means: "It could be two real payments on one day, or a copied row. We compare the date and the amount, not the description.",
          sum: null,
          flag: times === "twice" ? "Twice" : times,
        };
      }
      break;
    }
    case "DATE_SEQUENCE_ANOMALY": {
      const found = /^Row date "(.+)" is out of order next to "(.+)"$/.exec(summary);
      if (found) return { title: `${found[1]} comes after ${found[2]}`, means: "The other rows run in date order. A row out of place may have been added later.", sum: null, flag: "Out of order" };
      break;
    }
    case "OCR_LOW_CONFIDENCE":
      return { title: `Page ${coordinates[0]?.page ?? 1} is hard to read`, means: "It has no reliable text of its own, usually because it’s a scan. Compare its numbers with the page by eye.", sum: null, flag: "Hard to read" };
    case "ENCODING_ANOMALY":
      return { title: "Some text in this file is scrambled", means: "The PDF’s fonts don’t decode cleanly, so a few characters may be wrong.", sum: null, flag: "Scrambled" };
  }
  return { title: summary, means: detail, sum, flag: "Look here" };
}

/** Where a finding sits: the rows it is about, then the other figures that went into its sum. */
export function places(finding: VerificationFinding): { rows: Coordinate[]; parts: Coordinate[] } {
  const all = finding.evidence.coordinates;
  switch (finding.markerId) {
    case "CROSS_PAGE_TOTAL_MISMATCH":
      return { rows: all.slice(1), parts: all.slice(0, 1) };
    case "DUPLICATE_TRANSACTION":
      // Every repeated row cites its date and its amount, a point or two apart; one strip per row is enough.
      return { rows: all.filter((c, i) => all.findIndex((o) => o.page === c.page && Math.abs((o.rect?.y ?? 0) - (c.rect?.y ?? 0)) < 4) === i), parts: [] };
    default:
      return { rows: all.slice(0, 1), parts: all.slice(1) };
  }
}
