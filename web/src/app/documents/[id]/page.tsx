import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AppPage from "@/components/app/app-page";
import ConfirmSubmitButton from "@/components/confirm-submit-button";
import SavedReport from "@/components/report/saved-report";
import Bar from "@/components/site/bar";
import SubmitButton from "@/components/site/submit-button";
import type { DocumentRow } from "@/lib/documents";
import { formatDayTime } from "@/lib/format-date";
import { requireUser } from "@/lib/supabase/require-user";
import { deleteDocument, rerunDocument } from "../actions";

export const metadata = { title: "Report · ProofMart" };

type Doc = Pick<DocumentRow, "id" | "filename" | "status" | "result" | "error_message" | "storage_pathname" | "verification_version" | "document_hash" | "created_at" | "updated_at">;

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, email } = await requireUser(`/documents/${id}`);
  const { data: doc } = await supabase
    .from("documents")
    .select("id, filename, status, result, error_message, storage_pathname, verification_version, document_hash, created_at, updated_at")
    .eq("id", id)
    .maybeSingle<Doc>();
  if (!doc) notFound();

  const again = doc.storage_pathname && (
    <form action={rerunDocument.bind(null, doc.id)}>
      <SubmitButton className={doc.status === "ready" ? "textbtn" : "btn"} pendingLabel="Checking again">
        Check it again
      </SubmitButton>
    </form>
  );
  const remove = (
    <form
      action={async () => {
        "use server";
        await deleteDocument(doc.id);
        redirect("/documents");
      }}
    >
      <ConfirmSubmitButton confirmMessage={`Delete "${doc.filename}"? The file and its report are removed for good.`} className="textbtn">
        Delete
      </ConfirmSubmitButton>
    </form>
  );

  if (doc.status !== "ready" || !doc.result) {
    const busy = doc.status === "processing";
    return (
      <AppPage
        title={busy ? "Still checking." : "This one didn’t finish."}
        lede={busy ? "The report shows up here as soon as it’s done." : (doc.error_message ?? "Something went wrong while reading this file.")}
        current="/documents"
        email={email}
      >
        <p className="report-file">{doc.filename}</p>
        <div className="row">
          {busy ? (
            <Link href={`/documents/${doc.id}`} className="btn">
              Reload
            </Link>
          ) : (
            again || (
              <Link href="/check" className="btn">
                Choose the file again
              </Link>
            )
          )}
          {remove}
        </div>
      </AppPage>
    );
  }

  return (
    <>
      <Bar app current="/documents" email={email} />
      <main id="main" data-testid="saved-document-report">
        <SavedReport id={doc.id} name={doc.filename} hash={doc.document_hash} envelope={doc.result} hasFile={Boolean(doc.storage_pathname)}>
          <section className="keep">
            <h2 className="t-3">For the loan file</h2>
            <p>
              Checked <time dateTime={doc.updated_at}>{formatDayTime(doc.updated_at)}</time>. The signed PDF is dated and can’t be changed without breaking its signature.
            </p>
            <div className="row">
              {doc.document_hash && (
                <a className="btn" href={`/api/documents/${doc.id}/dossier`}>
                  Get the signed PDF
                </a>
              )}
              {again}
              {remove}
            </div>
          </section>
        </SavedReport>
      </main>
    </>
  );
}
