import { VERDICT } from "@/lib/plain";
import type { Verdict } from "@/lib/verification/types";

/** A verdict as its sign and its words, never colour alone. */
export default function VerdictTag({ verdict }: { verdict: Verdict }) {
  const { sign, label } = VERDICT[verdict];
  return (
    <span className="tag" data-verdict={verdict}>
      <span aria-hidden="true">{sign}</span>
      {label}
    </span>
  );
}
