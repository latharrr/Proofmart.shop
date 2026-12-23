import Link from "next/link";
import AppPage from "@/components/app/app-page";
import Notice from "@/components/app/notice";
import Pager from "@/components/app/pager";
import DropAnywhere from "@/components/check/drop-anywhere";
import ConfirmSubmitButton from "@/components/confirm-submit-button";
import VerdictTag from "@/components/site/verdict";
import type { DocumentRow } from "@/lib/documents";
import { formatDay } from "@/lib/format-date";
import { requireUser } from "@/lib/supabase/require-user";
import { deleteDocument } from "./actions";

export const metadata = { title: "Your reports · ProofMart" };

const PAGE_SIZE = 25;

type Row = Pick<DocumentRow, "id" | "filename" | "status" | "verdict" | "findings_count" | "error_message" | "page_count" | "created_at">;

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { supabase, email } = await requireUser("/documents");
  const page = Math.max(1, Math.trunc(Number((await searchParams).page)) || 1);
  const from = (page - 1) * PAGE_SIZE;

  const {
    data: docs,
    count,
    error,
  } = await supabase
    .from("documents")
    .select("id, filename, status, verdict, findings_count, error_message, page_count, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1)
    .returns<Row[]>();

  const total = count ?? 0;

  return (
    <AppPage title="Your reports" lede="Every statement you check while signed in is kept here. Only you can see them." current="/documents" email={email}>
      {docs?.length ? (
        <>
          <Link href="/check" className="drop-line">
            <b>Check another statement</b>
            <span>Drop the PDF anywhere on this page, or choose it</span>
          </Link>
          <ul className="list" data-testid="documents-list">
            {docs.map((doc) => (
              <li key={doc.id} className="list-row" data-testid="document-row" data-status={doc.status}>
                <span className="list-tag">
                  {doc.status === "ready" && doc.verdict ? (
                    <VerdictTag verdict={doc.verdict} />
                  ) : (
                    <span className="tag" data-verdict="INCONCLUSIVE">
                      {doc.status === "error" ? "Didn’t finish" : "Checking"}
                    </span>
                  )}
                </span>
                <div>
                  <Link href={`/documents/${doc.id}`} className="list-link">
                    {doc.filename}
                  </Link>
                  <p className="note">{about(doc)}</p>
                </div>
                <time className="note" dateTime={doc.created_at}>
                  {formatDay(doc.created_at)}
                </time>
                <form action={deleteDocument.bind(null, doc.id)}>
                  <ConfirmSubmitButton confirmMessage={`Delete "${doc.filename}"? The file and its report are removed for good.`} className="textbtn" aria-label={`Delete ${doc.filename}`}>
                    Delete
                  </ConfirmSubmitButton>
                </form>
              </li>
            ))}
          </ul>
          <Pager page={page} pages={Math.ceil(total / PAGE_SIZE)} href={(n) => (n > 1 ? `/documents?page=${n}` : "/documents")} />
        </>
      ) : error ? (
        <Notice alert title="We couldn’t load your reports." action={{ label: "Reload", href: page > 1 ? `/documents?page=${page}` : "/documents" }}>
          Nothing is lost. This is a problem on our side, so try again in a moment.
        </Notice>
      ) : page > 1 ? (
        <Notice title={`There’s nothing on page ${page}.`} action={{ label: "Back to the newest", href: "/documents" }}>
          The reports that were here may have been deleted.
        </Notice>
      ) : (
        <div className="empty" data-testid="documents-empty">
          <h2 className="t-3">Nothing here yet. Check your first statement.</h2>
          <p className="lede">Drop the PDF anywhere on this page or choose it. The report stays here, with a signed copy for the loan file.</p>
          <div className="row">
            <Link href="/check" className="btn">
              Check a statement
            </Link>
            <Link href="/check?sample" className="btn btn-line">
              Try the sample
            </Link>
          </div>
        </div>
      )}
      <DropAnywhere />
    </AppPage>
  );
}

function about(doc: Row): string {
  if (doc.status === "error") return doc.error_message ?? "Something went wrong while reading this file.";
  if (doc.status === "processing") return "Still being checked. Reload in a moment.";
  const pages = doc.page_count ? `${doc.page_count} ${doc.page_count === 1 ? "page" : "pages"}` : null;
  const found = doc.findings_count ? `${doc.findings_count} ${doc.findings_count === 1 ? "thing" : "things"} to look at` : null;
  return [pages, found].filter(Boolean).join(", ");
}
