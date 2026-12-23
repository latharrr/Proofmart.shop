/** Draws public/sample-statement.pdf. Run after changing src/lib/sample-statement.ts: npx tsx scripts/make-sample-statement.ts */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { SAMPLE_BANK, SAMPLE_PAGES, SAMPLE_PERIOD, amount } from "../src/lib/sample-statement";

const BLUE = rgb(0x2a / 255, 0x3b / 255, 1);
const RULE = rgb(0.8, 0.82, 1);
const [W, H, M] = [595, 842, 40];
const ROW = 28;
/** Left edge for text columns, right edge for amounts. */
const COL = { date: M, text: 98, out: 372, in: 458, balance: W - M };

async function main() {
  const doc = await PDFDocument.create();
  doc.setTitle("Sample bank statement");
  // Fixed dates keep the file byte-identical between runs.
  doc.setCreationDate(new Date("2026-12-01T00:00:00Z"));
  doc.setModificationDate(new Date("2026-12-01T00:00:00Z"));
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  SAMPLE_PAGES.forEach(({ rows }, p) => {
    const page = doc.addPage([W, H]);
    const left = (text: string, x: number, y: number, size: number, f: PDFFont = font) => page.drawText(text, { x, y, size, font: f, color: BLUE });
    const right = (text: string, x: number, y: number, size: number, f: PDFFont = font) => left(text, x - f.widthOfTextAtSize(text, size), y, size, f);

    left(SAMPLE_BANK.toUpperCase(), M, H - 58, 15, bold);
    left("Statement of account", M, H - 76, 10);
    left("SAMPLE APPLICANT", M, H - 90, 10);
    right("A/c XXXX XXXX 4821", W - M, H - 58, 10);
    right(SAMPLE_PERIOD, W - M, H - 76, 10);
    right("Sample file. Not a real account.", W - M, H - 90, 10);

    let y = H - 134;
    left("Date", COL.date, y, 9.5, bold);
    left("Particulars", COL.text, y, 9.5, bold);
    right("Withdrawal", COL.out, y, 9.5, bold);
    right("Deposit", COL.in, y, 9.5, bold);
    right("Balance", COL.balance, y, 9.5, bold);

    for (const row of rows) {
      page.drawLine({ start: { x: M, y: y - 10 }, end: { x: W - M, y: y - 10 }, thickness: 0.6, color: RULE });
      y -= ROW;
      left(row.date, COL.date, y, 10);
      left(row.text, COL.text, y, 10);
      if (row.out) right(amount(row.out), COL.out, y, 10);
      if (row.in) right(amount(row.in), COL.in, y, 10);
      right(amount(row.balance), COL.balance, y, 10);
    }
    left(`Page ${p + 1} of ${SAMPLE_PAGES.length}`, M, 40, 9);
  });

  writeFileSync(path.join(__dirname, "../public/sample-statement.pdf"), await doc.save({ useObjectStreams: false }));
}

void main();
