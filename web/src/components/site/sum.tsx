import type { Sum } from "@/lib/plain";

/** The sum behind a finding, set out the way you'd do it on paper. */
export default function SumView({ sum, from = "Balance before" }: { sum: Sum; from?: string }) {
  return (
    <dl className="sum">
      <div>
        <dt>{from}</dt>
        <dd>{sum.before}</dd>
      </div>
      {sum.in !== "0.00" && (
        <div>
          <dt>Came in</dt>
          <dd>+ {sum.in}</dd>
        </div>
      )}
      {sum.out !== "0.00" && (
        <div>
          <dt>Went out</dt>
          <dd>− {sum.out}</dd>
        </div>
      )}
      <div data-row="ours">
        <dt>Should be</dt>
        <dd>{sum.expected}</dd>
      </div>
      <div data-row="theirs">
        <dt>Statement says</dt>
        <dd>{sum.printed}</dd>
      </div>
    </dl>
  );
}
