"use client";

import { startTransition, useCallback, useRef, useState } from "react";
import type { Result } from "@/components/report/report";
import { openPdf, type OpenedPdf } from "@/lib/pdf/render";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_PAGES, type ProcessingErrorCode } from "@/lib/pdf/types";
import { SAMPLE_PDF } from "@/lib/sample-statement";

export type Failure = ProcessingErrorCode | "rate-limited" | "offline" | "empty" | "too-many";

export type CheckState =
  | { stage: "idle" }
  | { stage: "working"; name: string; opened: OpenedPdf | null }
  | { stage: "failed"; code: Failure; message: string; file: File | null }
  | { stage: "done"; file: File; opened: OpenedPdf; result: Result; hash: string | null; saved: boolean; documentId: string | null };

/** One pass of the recount sheet. A quicker answer waits for it, so the page never flashes past. */
const ONE_PASS = 1100;

class Refused extends Error {
  constructor(
    readonly code: Failure,
    message = "",
  ) {
    super(message);
  }
}

/**
 * Uploads straight to Vercel Blob with a presigned PUT, then hands
 * `/api/inspect` the URL. That gets past the platform's request-body limit and
 * keeps the file unreachable without the server's own credential.
 */
async function submitViaBlob(file: File): Promise<Response> {
  const { uploadPresigned } = await import("@vercel/blob/client");
  const blob = await uploadPresigned(file.name, file, { access: "private", handleUploadUrl: "/api/upload-token" });
  return fetch("/api/inspect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ blobUrl: blob.url, filename: file.name }),
  });
}

/**
 * Asks whether Blob is set up before using it. Trying and catching would log an
 * error in the console on every local upload, where it isn't.
 */
async function submit(file: File): Promise<Response> {
  try {
    const { available } = await fetch("/api/upload-token").then((r) => r.json());
    if (available) return await submitViaBlob(file);
  } catch {
    // Fall through to sending the file directly.
  }
  const form = new FormData();
  form.append("file", file);
  return fetch("/api/inspect", { method: "POST", body: form });
}

/** Null where the browser has no Web Crypto, such as an insecure origin. */
async function sha256(data: ArrayBuffer): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null;
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Opens the file here first, so a locked or broken PDF is refused without ever being uploaded. */
async function open(data: ArrayBuffer): Promise<OpenedPdf> {
  try {
    return await openPdf(data);
  } catch (err) {
    const name = err instanceof Error ? err.name : "";
    throw new Refused(name === "PasswordException" ? "password-protected" : name === "InvalidPDFException" ? "unreadable" : "processing-failed");
  }
}

export function useCheck() {
  const [state, setState] = useState<CheckState>({ stage: "idle" });
  const run = useRef(0);

  const start = useCallback((name: string, source: File[] | "sample") => {
    const id = ++run.current;
    const mine = () => run.current === id;
    let file: File | null = null;
    const began = performance.now();

    startTransition(() => setState({ stage: "working", name, opened: null }));
    window.scrollTo(0, 0);

    void (async () => {
      try {
        if (source === "sample") {
          const res = await fetch(SAMPLE_PDF).catch(() => null);
          if (!res?.ok) throw new Refused("offline");
          file = new File([await res.blob()], name, { type: "application/pdf" });
        } else {
          if (source.length > 1) throw new Refused("too-many", String(source.length));
          file = source[0];
        }
        if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) throw new Refused("invalid-file");
        if (file.size === 0) throw new Refused("empty");
        if (file.size > MAX_UPLOAD_BYTES) throw new Refused("too-large", `This one is ${(file.size / 1024 / 1024).toFixed(1)} MB, and the limit is 20 MB.`);

        const data = await file.arrayBuffer();
        const hash = await sha256(data);
        const opened = await open(data);
        if (opened.sizes.length > MAX_UPLOAD_PAGES) throw new Refused("too-large", `This one has ${opened.sizes.length} pages, and the limit is ${MAX_UPLOAD_PAGES}.`);
        if (!mine()) return;
        setState({ stage: "working", name, opened });

        const res = await submit(file).catch(() => {
          throw new Refused("offline");
        });
        const body = await res.json();
        if (!res.ok) throw new Refused(body.error?.code ?? "processing-failed", body.error?.message);

        await new Promise((r) => setTimeout(r, ONE_PASS - (performance.now() - began)));
        if (!mine()) return;
        setState({
          stage: "done",
          file,
          opened,
          result: { document: body.document, verification: body.verification },
          hash,
          saved: body.saved === true,
          documentId: body.documentId ?? null,
        });
      } catch (err) {
        if (!mine()) return;
        const refused = err instanceof Refused ? err : new Refused("processing-failed");
        startTransition(() => setState({ stage: "failed", code: refused.code, message: refused.message, file }));
      }
    })();
  }, []);

  const check = useCallback((files: File[]) => start(files[0].name, files), [start]);
  const sample = useCallback(() => start(SAMPLE_PDF.slice(1), "sample"), [start]);
  const reset = useCallback(() => {
    run.current += 1; // Whatever is still running no longer counts.
    startTransition(() => setState({ stage: "idle" }));
  }, []);

  return { state, check, sample, reset };
}
