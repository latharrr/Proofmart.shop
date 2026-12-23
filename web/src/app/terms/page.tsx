import Link from "next/link";
import Prose, { Section } from "@/components/site/prose";

export const metadata = {
  title: "Terms of service · ProofMart",
  description: "The terms under which ProofMart provides its document-verification service.",
};

// Operator details confirmed by the owner on 2026-10-25. Prices remain placeholders until the owner confirms them. Not reviewed by a lawyer.
export default function TermsPage() {
  return (
    <Prose
      title="Terms of service"
      lede={
        <>
          <p>The terms under which Deepanshu Lathar provides ProofMart. By creating an account or using the API, you accept these terms.</p>
          <p>These terms are a draft. A lawyer hasn’t reviewed them yet.</p>
        </>
      }
    >
      <Section id="service" title="The service">
        <p>
          ProofMart checks PDF documents, typically bank statements, against a fixed set of deterministic rules and reports what it found: a verdict (<code>CLEAR</code>, <code>REVIEW</code> or{" "}
          <code>FAIL</code>), the findings behind it, and where each finding sits on the page. It is delivered four ways on one engine: web upload, the public API, signed webhooks, and the{" "}
          <code>proofmart</code> CLI.
        </p>
      </Section>

      <Section id="account" title="Your account">
        <ul>
          <li>You must provide a working email address. Sign-in is handled by Supabase Auth; ProofMart never stores your password.</li>
          <li>You are responsible for keeping your credentials and API keys safe. An API key is shown once, at creation; only its SHA-256 hash is stored.</li>
          <li>
            You may revoke an API key at any time; revocation takes effect immediately. You may ask for your account to be deleted at any time by writing to{" "}
            <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a>.
          </li>
        </ul>
      </Section>

      <Section id="api" title="Using the API">
        <ul>
          <li>
            Your account carries a monthly plan quota, shared by all of its API keys and counted across verify, inspect and extract calls; each key also has a per-minute rate limit. The 51st call on a
            free plan in a calendar month (UTC) is refused with <code>402 quota_exceeded</code>.
          </li>
          <li>Do not share keys, embed them in client-side code, or use the service to harm, overload or probe it.</li>
          <li>We may revoke a key or suspend an account that is being abused, after telling you why where it is practical to do so.</li>
        </ul>
      </Section>

      <Section id="pricing" title="Pricing and payments">
        <p>
          <strong>The prices shown on this site are placeholders and are not confirmed with the business.</strong> Treat every price you see as provisional until the operator confirms the real
          pricing.
        </p>
        <p>Billing, when enabled, runs on Razorpay in INR. Online payments are not yet enabled; no charges are being collected today.</p>
        <p>
          Paid plans are described on <Link href="/account/billing">the billing page</Link>; refunds are covered by the <Link href="/refunds">refund policy</Link>.
        </p>
      </Section>

      <Section id="use" title="Acceptable use">
        <ul>
          <li>Only submit documents you are entitled to process. Do not use ProofMart to facilitate fraud, forgery or any unlawful act.</li>
          <li>Do not misrepresent a ProofMart result. See the disclaimers below about what a verdict does and does not mean.</li>
        </ul>
      </Section>

      <Section id="ip" title="Intellectual property">
        <p>
          ProofMart, its design and its code are the property of Deepanshu Lathar. Your documents remain yours; the verification results we generate for you are yours to use. Nothing here transfers
          any intellectual-property right except the right to use the service.
        </p>
      </Section>

      <Section id="disclaimers" title="What a verdict does not mean">
        <div className="callout">
          <p>
            A <strong>CLEAR</strong> verdict means every check that could run found no inconsistency. It is not a legal, forensic or accounting certification, and it does not confirm who issued a
            document or that it is authentic in a broader sense. Treat a ProofMart result as one input to a review, not a substitute for checking with the issuer.
          </p>
          <p>ProofMart is not SOC 2, ISO 27001, HIPAA or PCI certified. The service is provided as-is, without warranties of any kind.</p>
        </div>
      </Section>

      <Section id="liability" title="Liability">
        <p>
          To the maximum extent the law allows, Deepanshu Lathar&rsquo;s liability for anything arising from your use of ProofMart is limited to what you paid for the service in the twelve months
          before the claim. Deepanshu Lathar is not liable for indirect or consequential losses, including decisions made on the basis of a verification result.
        </p>
      </Section>

      <Section id="changes" title="Changes and termination">
        <p>
          We may change these terms; material changes will be noted here with the date, and continued use after a change means you accept the updated terms. Either side may end the relationship at any
          time: you by deleting your account, us by suspending or terminating access for a breach of these terms.
        </p>
      </Section>

      <Section id="law" title="Governing law and contact">
        <p>
          These terms are governed by the laws of India. Deepanshu Lathar, Delhi 110002. Questions: <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a>.
        </p>
        <p>Last updated: 25 October 2026.</p>
      </Section>
    </Prose>
  );
}
