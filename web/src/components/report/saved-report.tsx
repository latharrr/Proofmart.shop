"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { VerifyEnvelope } from "@/lib/api/envelope";
import { fromEnvelope } from "@/lib/pdf/saved-result";
import type { OpenedPdf } from "@/lib/pdf/render";
import Report from "./report";

/** A report from the database. The words are already here; only the pages have to be fetched. */
export default function SavedReport({ id, name, hash, envelope, hasFile, children }: { id: string; name: string; hash: string | null; envelope: VerifyEnvelope; hasFile: boolean; children: ReactNode }) {
  const [opened, setOpened] = useState<OpenedPdf | null>(null);
  const [lost, setLost] = useState(false);
  const result = useMemo(() => fromEnvelope(envelope), [envelope]);

  useEffect(() => {
    if (!hasFile) return;
    let gone = false;
    let pdf: OpenedPdf["pdf"] | undefined;
    void (async () => {
      try {
        const [res, { openPdf }] = await Promise.all([fetch(`/api/documents/${id}/file`), import("@/lib/pdf/render")]);
        if (!res.ok) throw new Error(`file ${res.status}`);
        const next = await openPdf(await res.arrayBuffer());
        pdf = next.pdf;
        if (gone) void pdf.loadingTask.destroy();
        else setOpened(next);
      } catch {
        if (!gone) setLost(true);
      }
    })();
    return () => {
      gone = true;
      void pdf?.loadingTask.destroy();
    };
  }, [id, hasFile]);

  return (
    <Report
      opened={opened}
      note={!hasFile ? "The PDF wasn’t kept with this report, so there are no pages to show." : lost ? "We couldn’t load the pages. Reload to try again. The report itself is all here." : undefined}
      result={result}
      name={name}
      hash={hash}
      top={
        <Link href="/documents" className="textbtn">
          All reports
        </Link>
      }
    >
      {children}
    </Report>
  );
}
