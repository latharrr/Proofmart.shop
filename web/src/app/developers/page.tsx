import Link from "next/link";
import CurlExample, { Code } from "@/components/account/curl-example";
import Prose, { Section } from "@/components/site/prose";
import { PLANS } from "@/lib/billing/plans";
import { CHECKS } from "@/lib/plain";
import { CHECK_SIGNATURE } from "@/lib/webhook-example";

export const metadata = {
  title: "Developers · ProofMart",
  description: "Send a PDF bank statement in one request and get back a verdict, with the page, the position and the arithmetic behind it.",
};

// What /v1/verify really returns for public/sample-statement.pdf, shortened where marked.
const REPLY = `{
  "document": { "filename": "sample-statement.pdf", "pageCount": 3, … },
  "classification": { "documentKind": "bank_statement", … },
  "verdict": "FAIL",
  "findings": [
    {
      "id": "finding-balance-break-p1-1",
      "markerId": "BALANCE_BREAK",
      "severity": "critical",
      "verdict": "FAIL",
      "evidence": {
        "summary": "Running balance differs from prior + credit − debit by -36,000.00",
        "detail": "12,640.00 + 84,000.00 − 0.00 = 96,640.00\\ndocument shows           60,640.00",
        "coordinates": [{ "page": 1, "rect": { "x": 510.5, "y": 180, "w": 45, "h": 10 } }, …]
      }
    },
    …
  ],
  "facts": [ … ],
  "processing": { "markersRun": ["BALANCE_BREAK", …], "markersSkipped": [], … }
}`;

const DELIVERY = `POST /proofmart HTTP/1.1
x-proofmart-event: verification.completed
x-proofmart-delivery: <the delivery's id>
x-proofmart-signature: sha256=<hex>

{ "id": "…", "type": "verification.completed", "createdAt": "…", "verificationId": "…", "result": { … } }`;

const CLI = `git clone https://github.com/latharrr/Proofmart.shop.git
export PROOFMART_API_KEY=<your key>
node Proofmart.shop/cli/bin/proofmart.mjs verify statement.pdf`;

const ERRORS: [string, string, string][] = [
  ["400", "invalid_request", "The request had no file field."],
  ["400", "invalid-file, unsupported", "The file isn’t a PDF, or it’s a kind we can’t read."],
  ["401", "missing_api_key, invalid_api_key, revoked_api_key", "Check the Authorization header and the key."],
  ["402", "quota_exceeded", "This month’s calls are used up. The count starts again on the 1st, UTC."],
  ["413", "too-large", "The PDF is too big or has more than 50 pages. Split it. Over about 4.5 MB the reply is plain text, not JSON."],
  ["422", "password-protected, unreadable", "The PDF is locked or damaged. Ask for a new copy."],
  ["429", "rate_limited", "Too many calls in a minute. Wait, then try again."],
  ["500", "processing-failed", "Our side failed. Try the same file again."],
];

export default function DevelopersPage() {
  const calls = (n: number) => n.toLocaleString("en-IN");
  return (
    <Prose
      title="One request, one verdict"
      current="/developers"
      lede={
        <>
          <p>Send the PDF from your own system and get back the same six checks as the website, with the page, the position and the sum behind each one.</p>
          <p>
            <Link href="/account/api-keys" className="btn">
              Get an API key
            </Link>
          </p>
        </>
      }
    >
      <Section id="send" title="Send a statement">
        <p>
          Post the PDF as a form field called <code>file</code>. Your request can be up to 4 MB, and the PDF up to 50 pages. Your key goes in the <code>Authorization</code> header. The file is read in memory and never stored.
        </p>
        <CurlExample />
      </Section>

      <Section id="reply" title="Read the reply">
        <p>
          This is the reply for <a href="/sample-statement.pdf">our sample statement</a>. Coordinates are in PDF points, measured from the top left of the page.
        </p>
        <Code text={REPLY} />
        <div className="table">
          <table>
            <thead>
              <tr>
                <th scope="col">Verdict</th>
                <th scope="col">What it means</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">
                  <code>FAIL</code>
                </th>
                <td>At least one balance doesn’t follow from the numbers before it.</td>
              </tr>
              <tr>
                <th scope="row">
                  <code>REVIEW</code>
                </th>
                <td>Nothing failed, but something needs a person to look at it.</td>
              </tr>
              <tr>
                <th scope="row">
                  <code>CLEAR</code>
                </th>
                <td>We added up the balances, and no check found anything wrong.</td>
              </tr>
              <tr>
                <th scope="row">
                  <code>INCONCLUSIVE</code>
                </th>
                <td>We found no balances we could add up, so we can’t say.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="checks" title="The six checks">
        <div className="table">
          <table>
            <thead>
              <tr>
                <th scope="col">markerId</th>
                <th scope="col">What it asks</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(CHECKS).map(([id, check]) => (
                <tr key={id}>
                  <th scope="row">
                    <code>{id}</code>
                  </th>
                  <td>{check.asks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Two lighter calls take the same request. <code>/v1/extract</code> gives you the text, tables and their positions without a verdict, and <code>/v1/inspect</code> tells you what kind of PDF it is and how many
          pages it has.
        </p>
      </Section>

      <Section id="webhooks" title="Get results by webhook">
        <p>
          <Link href="/account/webhooks">Add an address</Link> and we post each <code>/v1/verify</code> result to it. The event is <code>verification.completed</code>, or <code>verification.failed</code> when the file
          couldn’t be read.
        </p>
        <Code text={DELIVERY} />
        <p>Check the signature against the raw body before you trust it:</p>
        <Code text={CHECK_SIGNATURE} />
        <p>
          Answer with any 2xx within 10 seconds. Anything else is tried again once a day, up to 5 more times. The same delivery can arrive twice, so keep its{" "}
          <code>x-proofmart-delivery</code> id and skip repeats.
        </p>
      </Section>

      <Section id="errors" title="When it goes wrong">
        <div className="table">
          <table>
            <thead>
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Code</th>
                <th scope="col">What to do</th>
              </tr>
            </thead>
            <tbody>
              {ERRORS.map(([status, code, what]) => (
                <tr key={code}>
                  <th scope="row">{status}</th>
                  <td>
                    <code>{code}</code>
                  </td>
                  <td>{what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="limits" title="Limits">
        <ul>
          <li>
            {calls(PLANS.free.monthlyVerifyLimit)} calls a month on Free, {calls(PLANS.pro.monthlyVerifyLimit)} on <Link href="/#pricing">Pro</Link>, shared by all your keys.
          </li>
          <li>Each key can make 60 verify, 60 extract and 120 inspect calls a minute.</li>
          <li>Requests up to 4 MB and PDFs up to 50 pages. Bigger files, up to 20 MB, can be checked in the browser.</li>
        </ul>
      </Section>

      <Section id="cli" title="From the command line">
        <p>The tool needs Node 18 or newer and isn’t on npm yet, so run it from the repository.</p>
        <Code text={CLI} />
        <p>
          Add <code>--json</code> for the full reply, or <code>--output result.json</code> to save it.
        </p>
      </Section>
    </Prose>
  );
}
