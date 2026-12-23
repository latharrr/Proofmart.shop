import Link from "next/link";
import Prose, { Section } from "@/components/site/prose";

export const metadata = {
  title: "Refund policy · ProofMart",
  description: "How ProofMart handles plan cancellations and refunds.",
};

// Contact details confirmed by the owner on 2026-10-25. Not reviewed by a lawyer.
export default function RefundsPage() {
  return (
    <Prose
      title="Refund policy"
      lede={
        <>
          <p>How plan cancellations and refunds work. This page is a draft. A lawyer hasn’t reviewed it yet.</p>
        </>
      }
    >
      <Section id="status" title="Where payments stand today">
        <p>
          <strong>Online payments are not yet enabled. No charges are being collected today.</strong> The prices shown on the site are placeholders and are not confirmed with the business. The policy
          below describes how billing will work once it is enabled.
        </p>
      </Section>

      <Section id="cancel" title="Cancelling a plan">
        <ul>
          <li>
            The Pro upgrade on <Link href="/account/billing">the billing page</Link> is a single payment, not a subscription: nothing renews and nothing is charged again automatically.
          </li>
          <li>
            There is no in-app cancel button yet. To move back to the free plan, write to <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a> from the email address on the
            account.
          </li>
          <li>Downgrading to the free plan keeps your account and saved documents; only the quota changes.</li>
        </ul>
      </Section>

      <Section id="refunds" title="Refunds">
        <ul>
          <li>
            Failed or duplicate charges are refunded in full. Write to <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a> with the charge details; refunds are issued by hand, not
            automatically.
          </li>
          <li>
            Other refund requests are handled case by case. Write to <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a> with your account email and the charge details; we will
            answer with a decision.
          </li>
          <li>Approved refunds go back to the original payment method via Razorpay and can take 5–10 business days to appear, depending on the bank.</li>
        </ul>
      </Section>

      <Section id="contact" title="Questions">
        <p>
          Anything about a charge, a cancellation or a refund: <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a>.
        </p>
        <p>Last updated: 25 October 2026.</p>
      </Section>
    </Prose>
  );
}
