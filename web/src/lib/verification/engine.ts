import "server-only";

import { classifyDocumentKind } from "./document-kind";
import { MARKER_REGISTRY } from "./registry";
import type { MarkerContext, VerificationResult } from "./types";
import { computeVerdict } from "./verdict";

/**
 * Runs every registered marker against a document and computes the
 * deterministic aggregate verdict. Synchronous and pure given its inputs —
 * no network calls, no LLM, nothing non-deterministic.
 */
export class VerificationEngine {
  run(ctx: MarkerContext): VerificationResult {
    const markersRun: string[] = [];
    const markersSkipped: { markerId: string; reason: string }[] = [];
    const findings = [];

    for (const marker of MARKER_REGISTRY) {
      const outcome = marker.run(ctx);
      if (outcome.status === "applicable") {
        markersRun.push(marker.id);
        findings.push(...outcome.findings);
      } else {
        markersSkipped.push({ markerId: marker.id, reason: outcome.reason });
      }
    }

    const documentKind = classifyDocumentKind(ctx.document);
    let verdict = computeVerdict(findings, markersRun.length);

    // "CLEAR" has to mean the document's own numbers were checked. If no
    // arithmetic marker could compare a single row (an unreadable table, an
    // invoice, a receipt), finding nothing wrong proves nothing: say so.
    const checkedArithmetic = MARKER_REGISTRY.some((m) => m.category === "Arithmetic" && markersRun.includes(m.id));
    if (verdict === "CLEAR" && !checkedArithmetic) verdict = "INCONCLUSIVE";

    return { verdict, findings, markersRun, markersSkipped, documentKind };
  }
}
