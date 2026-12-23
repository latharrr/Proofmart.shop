/**
 * The sample statement. The hero lets you edit its first rows, the home page
 * explains its four faults, and public/sample-statement.pdf is drawn from it
 * (scripts/make-sample-statement.ts). tests/unit/sample-statement.test.ts runs
 * that PDF through the real engine, so the site only claims what it finds.
 *
 * Amounts are whole rupees. The bank, the account and every payment are made up.
 */
export interface StatementRow {
  date: string;
  text: string;
  out: number;
  in: number;
  balance: number;
}

export interface StatementPage {
  rows: StatementRow[];
}

export const SAMPLE_BANK = "Meridian Trust Bank";
export const SAMPLE_PERIOD = "01 Sep 2026 to 30 Nov 2026";
export const SAMPLE_PDF = "/sample-statement.pdf";

type Entry = [date: string, text: string, amount: number];

const SEP: Entry[] = [
  ["01 Sep", "NEFT CR/SALARY AUG 2026", 48000],
  ["02 Sep", "UPI/RENT/SEP", -14500],
  ["04 Sep", "NACH DR/TWO WHEELER EMI", -3860],
  ["06 Sep", "UPI/KIRANA STORE", -1245],
  ["09 Sep", "ATM WDL/PUNE", -5000],
  ["12 Sep", "UPI CR/ROOM SHARE", 2500],
  ["15 Sep", "POS/MEDICAL STORE", -790],
  ["17 Sep", "UPI/ELECTRICITY BOARD", -1130],
  ["19 Sep", "UPI/MILK AND PAPER", -640],
  ["21 Sep", "UPI/SCHOOL FEES", -6500],
  ["23 Sep", "POS/PETROL PUMP", -850],
  ["25 Sep", "UPI/MOBILE RECHARGE", -299],
  ["27 Sep", "UPI/GROCERY", -2310],
  ["29 Sep", "UPI CR/REFUND", 420],
  ["30 Sep", "INT CR/QUARTERLY", 96],
];

const OCT: Entry[] = [
  ["01 Oct", "NEFT CR/SALARY SEP 2026", 48000],
  ["02 Oct", "UPI/RENT/OCT", -14500],
  ["04 Oct", "NACH DR/TWO WHEELER EMI", -3860],
  ["07 Oct", "UPI/R KUMAR", -2500],
  ["07 Oct", "UPI/R KUMAR", -2500],
  ["10 Oct", "UPI/KIRANA STORE", -1880],
  ["13 Oct", "ATM WDL/PUNE", -4000],
  ["15 Oct", "POS/MEDICAL STORE", -655],
  ["17 Oct", "UPI/ELECTRICITY BOARD", -1210],
  ["19 Oct", "UPI CR/ROOM SHARE", 2500],
  ["22 Oct", "UPI/SCHOOL FEES", -6500],
  ["24 Oct", "POS/PETROL PUMP", -900],
  ["26 Oct", "UPI/MOBILE RECHARGE", -299],
  ["28 Oct", "UPI/GROCERY", -2475],
  ["31 Oct", "UPI/SWEET SHOP", -1140],
];

const NOV: Entry[] = [
  ["01 Nov", "NEFT CR/SALARY OCT 2026", 48000],
  ["02 Nov", "UPI/RENT/NOV", -14500],
  ["04 Nov", "NACH DR/TWO WHEELER EMI", -3860],
  ["07 Nov", "UPI/KIRANA STORE", -1615],
  ["11 Nov", "UPI/ELECTRICITY BOARD", -980],
  ["14 Nov", "ATM WDL/PUNE", -3000],
  ["18 Nov", "UPI CR/ROOM SHARE", 2500],
  ["12 Nov", "NEFT CR/CONSULTING", 15000],
  ["21 Nov", "UPI/SCHOOL FEES", -6500],
  ["23 Nov", "POS/PETROL PUMP", -870],
  ["25 Nov", "UPI/MOBILE RECHARGE", -299],
  ["27 Nov", "UPI/GROCERY", -2205],
  ["30 Nov", "POS/MEDICAL STORE", -430],
];

function ledger(open: number, entries: Entry[]): StatementRow[] {
  let balance = open;
  return entries.map(([date, text, amount]) => {
    balance += amount;
    return { date, text, out: Math.max(0, -amount), in: Math.max(0, amount), balance };
  });
}

const last = (rows: StatementRow[]) => rows[rows.length - 1].balance;

const OPENING: StatementRow = { date: "01 Sep", text: "Opening balance", out: 0, in: 0, balance: 12640 };
const honest = [OPENING, ...ledger(OPENING.balance, SEP)];
const october = ledger(last(honest), OCT);

/** What the edited salary row should have said. */
export const TRUE_SALARY = 48000;
/** Fault 1: 48,000 became 84,000, and nobody touched the balance. */
const september = honest.map((row, i) => (i === 1 ? { ...row, in: 84000 } : row));
/** Fault 3: November starts 4,000 higher than October ended. */
const PAGE_GAP = 4000;
const november = ledger(last(october) + PAGE_GAP, NOV);

/** Fault 2 is 07 Oct, printed twice. Fault 4 is 12 Nov, sitting after 18 Nov. */
export const SAMPLE_PAGES: StatementPage[] = [{ rows: september }, { rows: october }, { rows: november }];

/** 84000 → "84,000.00", grouped the Indian way like the statements it reads. */
export function amount(n: number): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** 84000 → "₹84,000"; paise only when there are any. */
export function rupees(n: number): string {
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
}
