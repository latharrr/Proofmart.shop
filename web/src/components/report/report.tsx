"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import SumView from "@/components/site/sum";
import type { OpenedPdf } from "@/lib/pdf/render";
import type { ProcessedDocument } from "@/lib/pdf/types";
import { CHECKS, VERDICT, answer, explain, places } from "@/lib/plain";
import type { VerificationResult } from "@/lib/verification/types";
import Desk, { type Mark } from "./desk";
import FileDetails from "./file-details";

export interface Result {
  document: ProcessedDocument;
  verification: VerificationResult;
}

const RANK = { FAIL: 0, REVIEW: 1, INCONCLUSIVE: 2 };

/** One layout for a check that's running, one that's finished, and a saved report. */
export default function Report({
  opened,
  note,
  result,
  name,
  hash,
  status,
  top,
  children,
}: {
  opened: OpenedPdf | null;
  /** Said on the blank sheet when there's no page to show. */
  note?: string;
  /** Null while the check is running. */
  result: Result | null;
  name: string;
  hash: string | null;
  /** What's happening while the check runs. */
  status?: ReactNode;
  /** What to do next, beside the file's name. */
  top?: ReactNode;
  /** Keeping, exporting or removing the report. */
  children?: ReactNode;
}) {
  const [active, setActive] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const found = useMemo(
    () =>
      (result?.verification.findings ?? [])
        .map((finding) => {
          const at = places(finding);
          return { ...finding, ...at, plain: explain(finding), page: at.rows[0]?.page };
        })
        .sort((a, b) => RANK[a.verdict] - RANK[b.verdict] || (a.page ?? 0) - (b.page ?? 0)),
    [result],
  );
  const marks = useMemo<Mark[]>(
    () => found.map(({ id, verdict, plain, rows, parts }) => ({ id, tone: verdict === "FAIL" ? "ours" : "look", flag: plain.flag, title: plain.title, rows, parts })),
    [found],
  );

  // The flags land first, then the worst one opens itself.
  const worst = found[0]?.id;
  useEffect(() => {
    if (!worst) return;
    const open = setTimeout(() => setActive((picked) => picked ?? worst), 700);
    return () => clearTimeout(open);
  }, [worst]);

  const pick = (id: string | null) => {
    setActive(id);
    if (id) requestAnimationFrame(() => document.getElementById(`find-${id}`)?.scrollIntoView({ block: "nearest" }));
  };

  const verdict = result?.verification.verdict;
  const said = result ? answer(result.verification, result.document.pageCount) : null;
  const head = said?.head ?? "Adding it up.";

  useEffect(() => {
    if (result) heading.current?.focus({ preventScroll: true });
  }, [result]);

  return (
    <div className="report" data-verdict={verdict ?? undefined}>
      <div className="report-top">
        <h1 ref={heading} tabIndex={-1} className="t-2 answer" data-word={head} data-state={verdict ?? "busy"}>
          {head}
        </h1>
        <p className="lede" role="status">
          {said ? said.why : status}
        </p>
        {verdict && verdict !== "FAIL" && result.verification.markersRun.includes("BALANCE_BREAK") && <p className="note">Adding up isn’t proof that the bank made the file. For that, ask for it from the bank directly.</p>}
        <p className="report-file">
          <span>{name}</span>
          {top}
        </p>
      </div>

      <Desk opened={opened} note={note} marks={opened ? marks : []} active={active} onPick={pick} busy={!result} />

      {result && (
        <div className="report-rest">
          {found.length > 0 && (
            <ol className="finds" aria-label="What we found">
              {found.map((f, i) => {
                const open = f.id === active;
                const next = found[i + 1];
                return (
                  <li key={f.id} id={`find-${f.id}`} data-open={open ? "" : undefined}>
                    <h2>
                      <button type="button" aria-expanded={open} onClick={() => pick(open ? null : f.id)}>
                        <span className="find-sign" data-verdict={f.verdict} aria-hidden="true">
                          {VERDICT[f.verdict].sign}
                        </span>
                        {f.plain.title}
                        {f.page && <small>Page {f.page}</small>}
                      </button>
                    </h2>
                    {open && (
                      <div className="find-body">
                        <p>{f.plain.means}</p>
                        {f.plain.sum && <SumView sum={f.plain.sum} from={f.parts[0] && f.parts[0].page !== f.page ? `Page ${f.parts[0].page} ended on` : undefined} />}
                        {next && (
                          <button type="button" className="textbtn" onClick={() => pick(next.id)}>
                            Next: {next.plain.title}
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          <section className="checked">
            <h2>What we checked</h2>
            <ul>
              {Object.entries(CHECKS).map(([id, check]) => {
                const hits = found.filter((f) => f.markerId === id);
                const ran = result.verification.markersRun.includes(id);
                const state = hits[0]?.verdict ?? (ran ? "CLEAR" : "INCONCLUSIVE");
                return (
                  <li key={id}>
                    <span className="find-sign" data-verdict={state} aria-hidden="true">
                      {VERDICT[state].sign}
                    </span>
                    <b>{check.name}</b>
                    <span>{hits.length ? `${hits.length} to look at` : ran ? "Fine" : id === "CROSS_PAGE_TOTAL_MISMATCH" && result.document.pageCount === 1 ? "There’s only one page." : check.skipped}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          {children}
          <FileDetails result={result} hash={hash} />
        </div>
      )}
    </div>
  );
}
