"use client";

import Link from "next/link";
import { useState, ViewTransition, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { SAMPLE_BANK, SAMPLE_PAGES, SAMPLE_PERIOD, TRUE_SALARY, amount, rupees, type StatementRow } from "@/lib/sample-statement";

type Column = "out" | "in" | "balance";
const COLUMN: Record<Column, string> = { out: "Withdrawal", in: "Deposit", balance: "Balance" };

const DOCTORED = SAMPLE_PAGES[0].rows.slice(0, 8);
const HONEST = DOCTORED.map((row, i) => (i === 1 ? { ...row, in: TRUE_SALARY } : row));
/** How the answer refers to each row out loud. */
const NAMES = ["opening", "salary", "rent", "EMI", "kirana", "ATM", "room share", "medical"];

/** Rupees per notch, and pixels per notch, when a number is dragged. */
const STEP = 500;
const NOTCH = 4;

const cents = (n: number) => Math.round(n * 100);
const follows = (rows: StatementRow[], i: number) => rows[i - 1].balance + rows[i].in - rows[i].out;

/** The figure that would make this row agree with the one above it. */
function agreeing(rows: StatementRow[], i: number, column: Column): number {
  const { in: came, out } = rows[i];
  if (i === 0) return rows[0].balance;
  if (column === "balance") return follows(rows, i);
  const moved = rows[i].balance - rows[i - 1].balance;
  return column === "in" ? moved + out : came - moved;
}

/**
 * The hero: a statement you can doctor, a pink recount laid over it, and a
 * headline that answers itself. The recount starts from the opening balance
 * and re-adds every row, so one wrong deposit throws off everything below it.
 */
export default function Recount() {
  const [rows, setRows] = useState(DOCTORED);
  const [draft, setDraft] = useState<{ cell: string; text: string } | null>(null);
  const [touched, setTouched] = useState(false);

  const recount = rows.reduce<number[]>((sums, r, i) => [...sums, i === 0 ? r.balance : sums[i - 1] + r.in - r.out], []);
  const split = rows.map((r, i) => cents(recount[i]) !== cents(r.balance));
  const wrong = rows.findIndex((r, i) => i > 0 && cents(follows(rows, i)) !== cents(r.balance));
  const ok = wrong === -1;

  const set = (i: number, column: Column, value: number) => {
    setTouched(true);
    setRows((now) => now.map((r, k) => (k === i ? { ...r, [column]: Math.max(0, value) } : r)));
  };

  // Drag sideways to change a number. It catches on the value that makes the
  // row agree, so putting a statement right feels like sheets falling into line.
  const drag = (i: number, column: Column) => (e: PointerEvent<HTMLInputElement>) => {
    if (e.button !== 0) return;
    const input = e.currentTarget;
    const from = e.clientX;
    const start = rows[i][column];
    const catchAt = agreeing(rows, i, column);
    let moving = false;

    const move = (ev: globalThis.PointerEvent) => {
      const dx = ev.clientX - from;
      if (!moving && Math.abs(dx) < 4) return;
      if (!moving) {
        moving = true;
        input.setPointerCapture(ev.pointerId);
        input.blur();
        document.documentElement.dataset.dragging = "";
      }
      const next = start + Math.round(dx / NOTCH) * STEP;
      set(i, column, Math.abs(next - catchAt) <= STEP * 2 ? catchAt : next);
    };
    const end = () => {
      input.removeEventListener("pointermove", move);
      delete document.documentElement.dataset.dragging;
      if (moving) window.getSelection()?.removeAllRanges();
    };
    input.addEventListener("pointermove", move);
    input.addEventListener("pointerup", end, { once: true });
    input.addEventListener("pointercancel", end, { once: true });
  };

  const nudge = (i: number, column: Column) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") e.currentTarget.blur();
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    setDraft(null);
    set(i, column, rows[i][column] + (e.key === "ArrowUp" ? STEP : -STEP));
  };

  const cell = (i: number, column: Column) => {
    const value = rows[i][column];
    if (column !== "balance" && !DOCTORED[i][column]) return null;
    const id = `${i}-${column}`;
    const text = draft?.cell === id ? draft.text : amount(value);
    return (
      <input
        className="num"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={`${COLUMN[column]}, ${rows[i].date}, ${rows[i].text}`}
        data-bait={!touched && i === 1 && column === "in" ? "" : undefined}
        // Digits are one "0" wide in Helvetica, commas and points half that.
        style={{ width: `calc(${text.replace(/\D/g, "").length + text.replace(/\d/g, "").length / 2}ch + 2px)` }}
        value={text}
        onPointerDown={drag(i, column)}
        onKeyDown={nudge(i, column)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          setDraft({ cell: id, text: e.target.value });
          const typed = Number(e.target.value.replace(/[,\s₹]/g, ""));
          if (e.target.value.trim() && Number.isFinite(typed)) set(i, column, cents(typed) / 100);
        }}
      />
    );
  };

  let why = "Every row follows from the one above it.";
  if (!ok) {
    const row = rows[wrong];
    const moved = row.balance - rows[wrong - 1].balance;
    const said = row.in ? `${rupees(row.in)} came in` : `${rupees(row.out)} went out`;
    const did = moved === 0 ? "didn’t move" : `${moved > 0 ? "rose" : "fell"} by ${rupees(Math.abs(moved))}`;
    why = `The ${NAMES[wrong]} row says ${said}, but the balance ${did}.`;
  }

  return (
    <div className="hero-in">
      <h1 className="t-1">
        Does this bank statement add&nbsp;up?{" "}
        <span className="answer" data-word={ok ? "Yes." : "No."} data-ok={ok ? "" : undefined}>
          {ok ? "Yes." : "No."}
        </span>
      </h1>

      <div className="stage" data-touched={touched ? "" : undefined}>
        <ViewTransition name="sheet" share="sheet" default="none">
          <div className="sheet">
            <div className="sheet-head">
              <p>
                <b>{SAMPLE_BANK}</b>
                Sample statement
              </p>
              <p>
                {SAMPLE_PERIOD}
                <br />
                Page 1 of {SAMPLE_PAGES.length}
              </p>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Particulars</th>
                  <th>Withdrawal</th>
                  <th>
                    <span className="wide">Deposit</span>
                    <span className="thin">In or out</span>
                  </th>
                  <th>Balance</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} data-wrong={i === wrong ? "" : undefined}>
                    <td>{r.date}</td>
                    <td>{r.text}</td>
                    <td>
                      {cell(i, "out")}
                      {i === 1 && !touched && (
                        <span className="bait" aria-hidden="true">
                          Drag this
                          <svg width="20" height="10" viewBox="0 0 20 10">
                            <path d="M5 1 1 5l4 4M15 1l4 4-4 4M1.5 5h17" fill="none" stroke="currentColor" strokeWidth="1.8" />
                          </svg>
                        </span>
                      )}
                    </td>
                    <td>{cell(i, "in")}</td>
                    <td>{cell(i, "balance")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ViewTransition>

        <div className="film" aria-hidden="true">
          <p>Recount</p>
          {recount.map((n, i) => (
            <span key={i} data-off={split[i] ? "" : undefined} data-first={i === wrong ? "" : undefined} style={{ "--i": i } as CSSProperties}>
              {amount(n)}
            </span>
          ))}
        </div>
        <p className="hero-hint">Change any number. Drag it sideways, or type over it.</p>
      </div>

      <div className="hero-side">
        <p className="hero-why" aria-live="polite">
          {why}{" "}
          <button
            type="button"
            className="textbtn"
            onClick={() => {
              setTouched(true);
              setRows(ok ? DOCTORED : HONEST);
            }}
          >
            {ok ? "Change it back" : "Put it right"}
          </button>
        </p>
        <p className="lede">ProofMart does this to a real PDF. It adds up every row again and shows you the exact line where the numbers stop agreeing. Made for loan desks.</p>
        <Link href="/check" className="btn">
          Check a statement
        </Link>
        <p className="note">
          PDF, up to 20 MB and 50 pages. No account needed.
          <br />
          We delete the file when the check is done.
        </p>
      </div>

    </div>
  );
}
