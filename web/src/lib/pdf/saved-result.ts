import type { VerifyEnvelope } from "@/lib/api/envelope";
import type { VerificationResult } from "@/lib/verification/types";
import type { ExtractedFact, ProcessedDocument } from "./types";

export const FACT_LABEL: Record<ExtractedFact["kind"], string> = {
  classification: "TYPE",
  title: "TITLE",
  "encoding-issue": "ENCODING",
  "ocr-needed": "OCR NEEDED",
  table: "TABLE",
  heading: "HEADING",
  link: "LINK",
  "form-field": "FORM FIELD",
  "ocr-text": "OCR TEXT",
};

/**
 * A saved `VerifyEnvelope` back into the shape a live check returns: the exact
 * inverse of `verifyEnvelope`, so one report component draws both.
 */
export function fromEnvelope(envelope: VerifyEnvelope): { document: ProcessedDocument; verification: VerificationResult } | null {
  if (!envelope.document || !envelope.classification || !envelope.verdict || !envelope.processing) {
    return null;
  }
  const document: ProcessedDocument = {
    source: "upload",
    filename: envelope.document.filename,
    sizeBytes: envelope.document.sizeBytes,
    pdfType: envelope.classification.pdfType,
    confidence: envelope.classification.confidence,
    pageCount: envelope.document.pageCount,
    processingTimeMs: envelope.processing.processingTimeMs,
    title: envelope.document.title,
    hasEncodingIssues: envelope.classification.hasEncodingIssues,
    isComplexLayout: envelope.classification.isComplexLayout,
    pages: envelope.processing.pages,
    facts: envelope.facts,
  };
  const verification: VerificationResult = {
    verdict: envelope.verdict,
    findings: envelope.findings,
    markersRun: envelope.processing.markersRun,
    markersSkipped: envelope.processing.markersSkipped,
    documentKind: envelope.classification.documentKind,
  };
  return { document, verification };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) return `${mb.toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}
