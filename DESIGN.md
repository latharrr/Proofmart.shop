# Design

ProofMart answers one question for a loan desk: does this bank statement add up? The site is built around that question, and around the one action that answers it, dropping in a PDF.

## The idea: the recount

A statement is counted twice. The bank's count is printed in blue on white paper. Ours is printed in pink on a sheet laid over it. Where the two agree, blue and pink overprint into dark ink. Where they don't, you see both.

The logo, the hero, the report marks, the sign-in sheet and the 404 page all use this. If something new needs decoration, use this or leave it plain.

## Colour

Tokens live in `web/src/styles/base.css`. Each colour has one job.

| Token | Value | Job |
|---|---|---|
| `--ink` | `#1b1147` | Text, main buttons, code blocks, footer. Also "both counts agree". |
| `--blue` | `#2a3bff` | What the bank printed |
| `--mag`, `--mag-text` | `#e4086a`, `#b30049` | What our recount says. Use `--mag-text` for small text. |
| `--pink` | `#ffc0d6` | The recount sheet, and the row that is wrong |
| `--yellow` | `#ffe14a` | ProofMart talking: page heads, the drop area |
| `--paper`, `--ground`, `--line` | `#fff`, `#f2f1f7`, `#d9d6e8` | Paper, the desk under it, table rules |

There is no green for "good" and no red for "bad". Each verdict has its own sign (`=`, `≠`, `?`, `–`) and words, so nothing depends on colour alone.

## Type

- **Anek Latin**, variable weight and width, through `next/font`. Headings are weight 800, tightly set. It comes from an Indian type family drawn to work across Indian scripts.
- **Helvetica** (`--doc`) for anything standing in for a bank statement, so a sample looks like a document and the interface doesn't.
- **System monospace** (`--code`) only for code and API names.

Sentence case everywhere. No small uppercase labels and no numbered section headings.

## Flow

1. `/` shows a statement you can edit. Drag a number and the balances recount.
2. `/check` takes a file by drop, paste, picker or sample. Dropping a PDF on the home page or the reports list goes straight there.
3. The page turns into the report, using the same sheet. The first line answers the question, the worst finding opens itself, and its row is marked on the page.
4. Signing in is offered after the report, never before it. `?next=` returns people to where they were.

Developer pages (`/developers`, API keys, webhooks) stay out of the way of someone checking one file.

## Motion

- `--settle` moves sheets: it overshoots once and comes back, like paper knocked into line. `--out` is for everything else.
- One `ViewTransition` named `sheet` carries the statement from home to check to report.
- Animate `transform`, `opacity` and `clip-path` only.
- Nothing waits for an animation. Under `prefers-reduced-motion` things change in place.
- No smooth-scroll library, no custom cursor, no numbers counting up.

## Words

Write what a loan officer would say out loud: "This balance is 36,000.00 too low", not "BALANCE_BREAK detected". Marker names appear only in the API and the developer guide. `web/src/lib/plain.ts` holds the translation, and its tests run it against the engine's real output.

The engine finds numbers that disagree. It can't know why, so write "may have been changed", never "was changed". Say what was not checked. Never imply AI, a score, or proof that a document is genuine.

## Files

| Path | Holds |
|---|---|
| `web/src/styles/` | `base` (tokens, shared parts), `home`, `report` (check and report), `app` (forms, signed-in and reading pages) |
| `web/src/components/home/recount.tsx` | The editable statement |
| `web/src/components/check/` | Drop, upload, progress |
| `web/src/components/report/` | The report, shared by live and saved results |
| `web/src/components/site/` | Bar, menu, footer, logo, verdict tag |
| `web/scripts/make-sample-statement.ts` | Rebuilds `public/sample-statement.pdf` from `lib/sample-statement.ts` |
