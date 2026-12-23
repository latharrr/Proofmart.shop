import Link from "next/link";
import SumView from "@/components/site/sum";
import VerdictTag from "@/components/site/verdict";
import { PLANS } from "@/lib/billing/plans";
import { SAMPLE_PAGES, amount, rupees } from "@/lib/sample-statement";

const [opening, salary] = SAMPLE_PAGES[0].rows;
const expected = opening.balance + salary.in;

/** What a finished check hands back, shown with the sample's own first finding. */
export function WhatYouGet() {
  return (
    <section className="get">
      <div className="get-slip">
        <VerdictTag verdict="FAIL" />
        <p className="t-3">
          Page 1, 01 Sep.
          <br />
          This balance is {amount(expected - salary.balance)} too low.
        </p>
        <SumView sum={{ before: amount(opening.balance), in: amount(salary.in), out: "0.00", expected: amount(expected), printed: amount(salary.balance) }} />
      </div>
      <div className="get-text">
        <h2 className="t-2">You get the row and the sum.</h2>
        <p className="lede">
          Tell the applicant the balance on 1 September is {rupees(expected - salary.balance)} short, and show them the row it’s on.
        </p>
        <ul className="ticks">
          <li>Every problem marked on the page it came from.</li>
          <li>The working shown, so anyone can check it with a calculator.</li>
          <li>A signed PDF of the result for the loan file, once you’re signed in.</li>
        </ul>
        <Link href="/check?sample" className="btn btn-line">
          Try it on the sample
        </Link>
      </div>
    </section>
  );
}

export function Limits() {
  return (
    <section className="limits">
      <div className="limits-in">
        <h2 className="t-2">Adding up isn’t the same as being real.</h2>
        <div>
          <p className="lede">
            Someone patient enough to redo every balance can make a fake that adds up. ProofMart tells you the numbers agree with each other. It can’t tell you the bank printed them, so keep
            asking for the account aggregator pull or the original email when it matters.
          </p>
          <ul className="ticks">
            <li>It reads the file you give it. It never logs in to a bank.</li>
            <li>It gives reasons, never a fraud score.</li>
            <li>The same file gets the same answer every time. No AI is involved.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export function Pricing() {
  const calls = (n: number) => n.toLocaleString("en-IN");
  return (
    <section id="pricing" className="pricing">
      <h2 className="t-2">Checking by hand is free.</h2>
      <div className="plans">
        <article>
          <h3>In your browser</h3>
          <p className="price">₹0</p>
          <p>Drop in a PDF, read the report. No account needed. Sign in and your reports are kept.</p>
          <Link href="/check" className="btn">
            Check a statement
          </Link>
        </article>
        <article>
          <h3>API, Free</h3>
          <p className="price">₹0</p>
          <p>{calls(PLANS.free.monthlyVerifyLimit)} API calls a month, with webhooks and the command line tool.</p>
          <Link href="/signup" className="btn btn-line">
            Get an API key
          </Link>
        </article>
        <article>
          <h3>API, Pro</h3>
          <p className="price">
            {rupees(PLANS.pro.priceInPaise / 100)} <small>once</small>
          </p>
          <p>{calls(PLANS.pro.monthlyVerifyLimit)} API calls a month and priority email support. One payment, nothing renews.</p>
          <Link href="/account/billing" className="btn btn-line">
            Upgrade to Pro
          </Link>
        </article>
      </div>
    </section>
  );
}

export function FromYourCode() {
  return (
    <section className="code-strip">
      <div>
        <h2 className="t-2">Hundreds a day? Send them from your code.</h2>
        <p className="lede">One request with the PDF, one verdict with its reasons back. The same six checks as the page above.</p>
        <Link href="/developers" className="btn btn-line">
          Read the developer guide
        </Link>
      </div>
      <pre tabIndex={0}>
        <code>
          {`curl https://proofmart.shop/v1/verify \\
  -H "Authorization: Bearer $PROOFMART_API_KEY" \\
  -F file=@statement.pdf

`}
          <span>{`{
  "verdict": "`}</span>
          <mark>FAIL</mark>
          <span>{`",
  "findings": [{
    "markerId": "BALANCE_BREAK",
    "evidence": {
      "coordinates": [{ "page": 1, "rect": … }]
    }
  }]
}`}</span>
        </code>
      </pre>
    </section>
  );
}

export function LastCall() {
  return (
    <section className="last">
      <h2 className="t-1">Got one open right now?</h2>
      <Link href="/check" className="btn">
        Check a statement
      </Link>
      <p className="lede">Or drop the PDF anywhere on this page.</p>
    </section>
  );
}
