"use client";

import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";
import Report from "@/components/report/report";
import { useSessionEmail } from "@/components/site/use-session-email";
import { holdFiles, takeFiles } from "./held-files";
import { useCheck, type Failure } from "./use-check";
import { useFileDrop } from "./use-file-drop";

/** `again` means the same file could work next time, so offer that first. */
const WENT_WRONG: Record<Failure, { head: string; body: string; again?: boolean }> = {
  "invalid-file": { head: "That isn’t a PDF.", body: "ProofMart reads PDF statements. If yours is a photo or a spreadsheet, ask for the PDF the bank sends." },
  empty: { head: "That file is empty.", body: "The download may have been cut off. Get the file again and try the new copy." },
  "too-many": { head: "One at a time, please.", body: "Drop the one you want to check first." },
  "too-large": { head: "That file is too big.", body: "Download fewer months at a time, or split the file." },
  "password-protected": { head: "This PDF is locked.", body: "Banks often lock statements with a password. Open it with the password, print it to a new PDF, and check that copy. The locked file never left your device." },
  unreadable: { head: "We couldn’t open this file.", body: "It may be damaged or cut short. Download it again and try the new copy." },
  unsupported: { head: "We can’t read this kind of PDF.", body: "Open it, print it to a new PDF, and check that copy." },
  "processing-failed": { head: "That didn’t work.", body: "Something went wrong on our side. Try it again, and if it keeps happening, tell us.", again: true },
  "rate-limited": { head: "Give it ten minutes.", body: "That’s a lot of statements in a short time. Wait a little, then try again.", again: true },
  offline: { head: "We couldn’t reach ProofMart.", body: "Check your connection, then try again.", again: true },
};

export default function Check() {
  const { state, check, sample, reset } = useCheck();
  const over = useFileDrop(check);
  const email = useSessionEmail();
  const heading = useRef<HTMLHeadingElement>(null);
  const failed = state.stage === "failed" ? state : null;

  // A file dropped on another page, or a link to the sample, starts by itself.
  useEffect(() => {
    const files = takeFiles();
    if (files.length) check(files);
    else if (new URLSearchParams(window.location.search).has("sample")) sample();
  }, [check, sample]);

  useEffect(() => {
    if (failed) heading.current?.focus();
  }, [failed]);

  const another = () => {
    window.history.replaceState(null, "", "/check");
    reset();
  };

  if (state.stage === "working") {
    return (
      <Report
        opened={state.opened}
        result={null}
        name={state.name}
        hash={null}
        status={<Waiting />}
        top={
          <button type="button" className="textbtn" onClick={another}>
            Stop
          </button>
        }
      />
    );
  }

  if (state.stage === "done") {
    return (
      <Report
        opened={state.opened}
        result={state.result}
        name={state.file.name}
        hash={state.hash}
        top={
          <button type="button" className="textbtn" onClick={another}>
            Check another
          </button>
        }
      >
        <section className="keep">
          {state.saved ? (
            <>
              <h2 className="t-3">Saved to your reports.</h2>
              <p>The signed PDF is dated and can’t be changed without breaking its signature. Put it in the loan file.</p>
              <div className="row">
                {state.documentId && (
                  <a className="btn" href={`/api/documents/${state.documentId}/dossier`}>
                    Get the signed PDF
                  </a>
                )}
                <Link className="btn btn-line" href="/documents">
                  All reports
                </Link>
              </div>
            </>
          ) : email ? (
            <>
              <h2 className="t-3">This one wasn’t saved.</h2>
              <p>The check worked, but we couldn’t add it to your reports. Run it again to keep it.</p>
              <button type="button" className="btn" onClick={() => check([state.file])}>
                Check it again
              </button>
            </>
          ) : (
            <>
              <h2 className="t-3">This report isn’t saved.</h2>
              <p>When you’re signed in, every check is kept, with a signed PDF you can put in the loan file.</p>
              {/* Signing in with a password stays in this tab, so the same file is checked again and kept. */}
              <Link className="btn" href="/login?next=/check" onClick={() => holdFiles([state.file])}>
                Sign in to keep reports
              </Link>
            </>
          )}
        </section>
      </Report>
    );
  }

  const wrong = failed && { ...WENT_WRONG[failed.code], file: failed.file };
  return (
    <div className="drop" data-over={over ? "" : undefined}>
      <div className="drop-in">
        <ViewTransition name="sheet" share="sheet" default="none">
          <div className="drop-sheet">
            <h1 ref={heading} tabIndex={-1} className="t-1">
              {over ? "Let go." : (wrong?.head ?? "Drop a bank statement here.")}
            </h1>
            {failed && wrong && (
              <p className="lede" role="alert">
                {failed.code === "too-large" && `${failed.message} `}
                {wrong.body}
              </p>
            )}
            <div className="row">
              {wrong?.again && wrong.file && (
                <button type="button" className="btn" onClick={() => check([wrong.file!])}>
                  Try again
                </button>
              )}
              <label className={wrong?.again ? "btn btn-line" : "btn"}>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr"
                  onChange={(e) => {
                    const files = [...(e.target.files ?? [])];
                    e.target.value = ""; // So picking the same file again still counts.
                    if (files.length) check(files);
                  }}
                />
                Choose a PDF
              </label>
              {!wrong && (
                <button type="button" className="btn btn-line" onClick={sample}>
                  Try the sample
                </button>
              )}
            </div>
            <p className="note">PDF, up to 20 MB and 50 pages.</p>
          </div>
        </ViewTransition>
        <p className="lede">
          We read it, add it up and show you what doesn’t agree.
          <br />
          {email ? "The report is saved to your account." : "Then we delete it. Nothing is kept unless you’re signed in."}
        </p>
      </div>
    </div>
  );
}

/** Scans are read with OCR, which takes a while. Say so rather than leave someone wondering. */
function Waiting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  return slow ? "Scanned pages take longer to read. Still going." : "Reading every row and adding it up again.";
}
