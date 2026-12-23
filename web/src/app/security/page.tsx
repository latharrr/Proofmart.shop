import Link from "next/link";
import Prose, { Section } from "@/components/site/prose";

export const metadata = {
  title: "Security · ProofMart",
  description: "How ProofMart stores, processes, retains, deletes and signs your documents, and who can see them.",
};

/*
 * Written for a buyer's security reviewer, who arrives with a checklist and
 * wants each answer in one line, then the detail behind it. Every statement
 * here describes code that exists today: storage and deletion in
 * app/api/inspect + app/documents/actions.ts, retention windows in
 * lib/retention.ts (pruned daily by the /api/webhooks/sweep cron), signing in
 * lib/signing, webhook signing in lib/webhooks. Nothing aspirational.
 */
const RETENTION = [
  { data: "File uploaded while signed out", kept: "Not kept", how: "Deleted as soon as the scan finishes" },
  { data: "File sent to the API", kept: "Not stored", how: "Processed in memory; only the response leaves" },
  { data: "Saved document: original file and result", kept: "Until you delete it", how: "You, from Your reports; record and file go together" },
  { data: "Webhook delivery log, including the result payload", kept: "90 days", how: "Pruned automatically, daily" },
  { data: "Audit events (sign-ins, uploads, key and webhook changes)", kept: "180 days", how: "Pruned automatically, daily" },
  { data: "Rate-limit counters", kept: "1 day", how: "Pruned automatically, daily" },
  { data: "API keys, stored as a SHA-256 hash, never the raw key", kept: "Until revoked", how: "You; revoking takes effect immediately" },
];

const PROVIDERS = [
  { name: "Vercel", role: "Hosting, serverless compute, private Blob storage", holds: "Uploaded files, while they are kept" },
  { name: "Supabase", role: "Postgres database, authentication", holds: "Account data and saved scan results" },
  { name: "Razorpay", role: "Payments for the Pro plan, once billing is enabled", holds: "Your email, user ID and the order; card, UPI or bank details you enter at checkout stay with Razorpay" },
  {
    name: "Google Analytics",
    role: "Counting visits and seeing which pages are used",
    holds: "Page addresses, referrer, approximate location, and browser and device details; never your files or results",
  },
];

export default function SecurityPage() {
  return (
    <Prose
      title="What happens to your files"
      lede={
        <>
          <p>Where files are stored, who can see them, how long they’re kept and how they’re deleted. This is how it’s built today, including what isn’t done yet.</p>
        </>
      }
    >
      <Section id="glance" title="The short version">
        <div className="table">
          <table>
            <tbody>
              <tr>
                <th scope="row">Checked while signed out</th>
                <td>Read, then deleted as soon as the check finishes. Nothing about the file is kept.</td>
              </tr>
              <tr>
                <th scope="row">Sent through the API</th>
                <td>Read in memory and never stored. Only the response leaves.</td>
              </tr>
              <tr>
                <th scope="row">Checked while signed in</th>
                <td>Kept in private storage until you delete it. Only you can see it.</td>
              </tr>
              <tr>
                <th scope="row">AI</th>
                <td>None. No document goes to an outside AI or OCR service.</td>
              </tr>
              <tr>
                <th scope="row">Certifications</th>
                <td>None yet. ProofMart is not SOC 2, ISO 27001, HIPAA or PCI certified.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="storage" title="Storage">
        <p>
          Uploaded PDFs are written to a <strong>private</strong> Vercel Blob store, not a public one. The browser uploads directly to that store with a short-lived, single-use token restricted by
          size and content type, so the file is never routed through anyone else on the way.
        </p>
        <p>A private blob&rsquo;s URL is not enough to read it. Retrieving a file needs the server&rsquo;s own storage credential, which never reaches the browser.</p>
      </Section>

      <Section id="access" title="Access control">
        <ul>
          <li>
            Every table (documents, API keys, webhooks, usage, audit events) enforces Postgres <strong>Row Level Security</strong>. A query only ever returns rows owned by the requesting user,
            enforced in the database, not just in application code.
          </li>
          <li>Every server request that touches your data re-verifies your session before it runs a query.</li>
          <li>
            The Supabase service-role key, which bypasses Row Level Security, is used for a small set of server-side operations only (validating an API key, recording usage, delivering a webhook) and
            is never sent to the browser.
          </li>
        </ul>
      </Section>

      <Section id="processing" title="Processing">
        <p>
          PDF parsing, positioned-text extraction and OCR (Tesseract, bundled and run in-process) all happen server-side inside ProofMart&rsquo;s own runtime.{" "}
          <strong>No document content is sent to a third-party AI or OCR API.</strong>
        </p>
        <p>
          Verification is a fixed set of deterministic rules (arithmetic reconciliation, date order, duplicate detection, encoding and OCR confidence), not a machine-learning model making a judgment
          call. The same bytes always produce the same result.
        </p>
      </Section>

      <Section id="retention" title="Retention">
        <p>What is kept depends on how a document arrived.</p>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Kept for</th>
                <th scope="col">Removed by</th>
              </tr>
            </thead>
            <tbody>
              {RETENTION.map((r) => (
                <tr key={r.data}>
                  <th scope="row">{r.data}</th>
                  <td data-label="Kept for">{r.kept}</td>
                  <td data-label="Removed by">{r.how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          If you register a webhook, each delivery&rsquo;s payload is the verification result, which includes extracted text and finding summaries. That log exists so failed deliveries can be retried
          and debugged, and it is pruned after 90 days.
        </p>
      </Section>

      <Section id="deletion" title="Deletion">
        <ul>
          <li>Signed-out uploads delete themselves: the stored file is removed as soon as the scan finishes.</li>
          <li>A saved document stays until you delete it. Deleting removes its database record and its stored file together, never one without the other.</li>
          <li>Revoking an API key takes effect immediately; the stored hash can no longer authenticate a request.</li>
        </ul>
        <p>
          <Link href="/documents">See and delete your saved documents</Link>
        </p>
      </Section>

      <Section id="signing" title="Signing & encryption">
        <ul>
          <li>
            Downloadable dossiers are signed with <strong>Ed25519</strong> using Node&rsquo;s own <code>crypto</code> module. A modified dossier fails verification, and anyone can check one at{" "}
            <code>/v1/verify-signature</code> without an account.
          </li>
          <li>
            Webhook deliveries are signed with <strong>HMAC-SHA256</strong> in the <code>x-proofmart-signature</code> header, so a receiver can confirm a delivery came from ProofMart.
          </li>
          <li>All traffic is served over HTTPS.</li>
          <li>Data at rest (documents, results, account data) sits in Supabase&rsquo;s managed Postgres and Vercel Blob, both encrypted at rest by those providers.</li>
        </ul>
      </Section>

      <Section id="api" title="API & webhooks">
        <ul>
          <li>
            <code>/v1/verify</code>, <code>/v1/extract</code> and <code>/v1/inspect</code> require a Bearer API key and are rate-limited per key.
          </li>
          <li>API keys are shown once, at creation. Only a SHA-256 hash is stored; ProofMart cannot recover a raw key.</li>
          <li>A webhook URL is checked against private and internal address ranges when you add it, and again immediately before every delivery attempt.</li>
        </ul>
      </Section>

      <Section id="auth" title="Authentication">
        <p>
          Sign-in is handled by Supabase Auth: email and password, and Google OAuth where configured. ProofMart never stores passwords itself; Supabase hashes and stores credentials on its own
          infrastructure. Sessions are cookie-based.
        </p>
      </Section>

      <Section id="providers" title="Providers">
        <p>Two infrastructure providers handle data, and a payment processor handles Pro checkout. No other third party receives document content. Google Analytics measures visits to the site.</p>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th scope="col">Provider</th>
                <th scope="col">Used for</th>
                <th scope="col">Holds</th>
              </tr>
            </thead>
            <tbody>
              {PROVIDERS.map((p) => (
                <tr key={p.name}>
                  <th scope="row">{p.name}</th>
                  <td data-label="Used for">{p.role}</td>
                  <td data-label="Holds">{p.holds}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="limits" title="What a verdict does not mean">
        <div className="callout">
          <p>
            A <strong>CLEAR</strong> verdict means every check that could run found no inconsistency. It is not a legal, forensic or accounting certification, and it does not confirm who issued a
            document or that it is authentic in a broader sense. Treat a ProofMart result as one input to a review, not a substitute for checking with the issuer.
          </p>
          <p>ProofMart is not SOC 2, ISO 27001, HIPAA or PCI certified, and does not claim GDPR certification; GDPR has no formal certification scheme to hold.</p>
        </div>
      </Section>

      <Section id="report" title="Reporting an issue">
        <p>
          To report a security issue, write to <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a>. The address is also published at{" "}
          <a href="/.well-known/security.txt">/.well-known/security.txt</a>. Include what you found, how to reproduce it, and how to reach you. There is no bug-bounty program; urgent reports go first.
        </p>
      </Section>
    </Prose>
  );
}
