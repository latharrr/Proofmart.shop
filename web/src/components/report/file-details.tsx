"use client";

import CopyButton from "@/components/site/copy-button";
import { FACT_LABEL, formatBytes } from "@/lib/pdf/saved-result";
import type { PdfType } from "@/lib/pdf/types";
import type { Result } from "./report";

const KIND: Record<PdfType, string> = { TextBased: "Text", Scanned: "Scan", ImageBased: "Images", Mixed: "Part text, part scan" };

/** The parts of a report that only some people need, folded away. */
export default function FileDetails({ result: { document: doc, verification }, hash }: { result: Result; hash: string | null }) {
  return (
    <div className="more">
      <details>
        <summary>About this file</summary>
        <dl>
          <div>
            <dt>Size</dt>
            <dd>{formatBytes(doc.sizeBytes)}</dd>
          </div>
          <div>
            <dt>Pages</dt>
            <dd>{doc.pageCount}</dd>
          </div>
          <div>
            <dt>Made of</dt>
            <dd>{KIND[doc.pdfType]}</dd>
          </div>
          {hash && (
            <div>
              <dt>SHA-256</dt>
              <dd>
                <code>{hash}</code>
                <CopyButton text={hash} label="Copy" />
              </dd>
            </div>
          )}
        </dl>
      </details>

      {doc.facts.length > 0 && (
        <details>
          <summary>Everything else we read</summary>
          <p className="note">What we picked up while reading the pages. None of it counts for or against the statement.</p>
          <ul>
            {doc.facts.map((fact) => (
              <li key={fact.id}>
                <b>{FACT_LABEL[fact.kind]}</b> {fact.detail} <small>Page {fact.page}</small>
              </li>
            ))}
          </ul>
        </details>
      )}

      <details>
        <summary>For developers</summary>
        <p className="note">The same answer the API gives, with its own codes.</p>
        <ul>
          <li>
            <code>{verification.verdict}</code>
          </li>
          {verification.findings.map((f) => (
            <li key={f.id}>
              <code>
                {f.markerId} {f.evidence.detail}
              </code>
            </li>
          ))}
        </ul>
        <CopyButton text={JSON.stringify({ document: doc, verification }, null, 2)} label="Copy the JSON" />
      </details>
    </div>
  );
}
