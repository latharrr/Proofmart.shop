import type { CSSProperties, ReactNode } from "react";
import InView from "@/components/site/in-view";
import VerdictTag from "@/components/site/verdict";
import { CHECKS } from "@/lib/plain";
import { SAMPLE_PAGES, amount, type StatementRow } from "@/lib/sample-statement";
import type { Verdict } from "@/lib/verification/types";

const [, october, november] = SAMPLE_PAGES.map((p) => p.rows);

/** The end of October and the start of November, where the sample's pages stop following each other. */
const PAGE_TURN = [...october.slice(-2), ...november.slice(0, 3)];
let running = PAGE_TURN[0].balance;
const PAGE_TURN_RECOUNT = PAGE_TURN.map((row, i) => (i === 0 ? running : (running += row.in - row.out)));

const OUT_OF_ORDER = november.slice(4, 9);
const TWICE = october.slice(2, 6);
const SCRAMBLED = november.slice(8, 11).map((r, i) => (i === 1 ? { ...r, text: "P□S/P□TR□L P□MP" } : r));

function Rows({ rows, flag }: { rows: StatementRow[]; flag?: (row: StatementRow) => boolean }) {
  return (
    <table>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} data-flag={flag?.(r) ? "" : undefined}>
            <td>{r.date}</td>
            <td>{r.text}</td>
            <td>{r.out ? amount(r.out) : null}</td>
            <td>{r.in ? amount(r.in) : null}</td>
            <td>{amount(r.balance)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Panel({ tone, title, verdict, checks, children }: { tone: string; title: string; verdict: Verdict; checks: [id: string, body: string][]; children: ReactNode }) {
  return (
    <section className="q" data-tone={tone}>
      <div className="q-in">
        <div className="q-text">
          <h2 className="t-2">{title}</h2>
          <dl>
            {checks.map(([id, body]) => (
              <div key={id}>
                <dt>{CHECKS[id].name}</dt>
                <dd>{body}</dd>
              </div>
            ))}
          </dl>
          <p className="q-verdict">
            If not: <VerdictTag verdict={verdict} />
          </p>
        </div>
        <InView className="q-show">{children}</InView>
      </div>
    </section>
  );
}

/** The six checks, as the three questions they answer. Each panel slides over the last like the next sheet on a pile. */
export default function Questions() {
  return (
    <div id="how" className="qs">
      <Panel
        tone="pink"
        title="First, do the numbers agree?"
        verdict="FAIL"
        checks={[
          ["BALANCE_BREAK", "Take the last balance, add what came in, subtract what went out. That has to equal the next balance, on every row."],
          ["CROSS_PAGE_TOTAL_MISMATCH", "Page 3 has to pick up where page 2 ended. If it doesn’t, a page may be missing, or a number may have been changed."],
        ]}
      >
        <div className="stage turn" role="img" aria-label="Page 2 ends on 34,613.00. Page 3 starts with a deposit of 48,000.00 and a balance of 86,613.00, but the recount makes it 82,613.00.">
          <div className="sheet">
            <Rows rows={PAGE_TURN.slice(0, 2)} />
            <p>Page 2 of 3</p>
          </div>
          <div className="sheet">
            <Rows rows={PAGE_TURN.slice(2)} />
          </div>
          <div className="film">
            {PAGE_TURN.map((row, i) => (
              <span key={i} data-off={row.balance !== PAGE_TURN_RECOUNT[i] ? "" : undefined} data-first={i === 2 ? "" : undefined} data-page={i > 1 ? "3" : "2"} style={{ "--i": i } as CSSProperties}>
                {amount(PAGE_TURN_RECOUNT[i])}
              </span>
            ))}
          </div>
        </div>
      </Panel>

      <Panel
        tone="blue"
        title="Then, does the order make sense?"
        verdict="REVIEW"
        checks={[
          ["DATE_SEQUENCE_ANOMALY", "Rows run in date order. One that jumps back may have been added later."],
          ["DUPLICATE_TRANSACTION", "The same amount twice on one day could be two real payments, or a copied row. We point at it and you decide."],
        ]}
      >
        <div className="stage flags" role="img" aria-label="A row dated 12 Nov sits after 18 Nov. Two rows on 07 Oct both take out 2,500.00.">
          <div className="sheet">
            <Rows rows={OUT_OF_ORDER} flag={(r) => r.date === "12 Nov"} />
            <svg className="belongs" viewBox="0 0 62 138" aria-hidden="true">
              <path d="M4 124h46V14H6" pathLength="1" />
              <path d="M18 3 6 14l12 11" pathLength="1" />
            </svg>
          </div>
          <div className="sheet">
            <Rows rows={TWICE} flag={(r) => r.date === "07 Oct"} />
          </div>
        </div>
      </Panel>

      <Panel
        tone="paper"
        title="And could we read all of it?"
        verdict="REVIEW"
        checks={[
          ["OCR_LOW_CONFIDENCE", "A scanned page is a picture. We read it with OCR and tell you which pages those were, so you can check them by eye."],
          ["ENCODING_ANOMALY", "Some PDFs look fine but copy out as nonsense. We say so instead of guessing."],
        ]}
      >
        <div className="stage scan" role="img" aria-label="A blurred, slightly crooked scan of a statement page, and a row whose letters have turned into boxes.">
          <div className="sheet" data-scan="">
            <Rows rows={october.slice(5, 11)} />
          </div>
          <div className="sheet">
            <Rows rows={SCRAMBLED} flag={(r) => r.text.includes("□")} />
          </div>
        </div>
      </Panel>
    </div>
  );
}
