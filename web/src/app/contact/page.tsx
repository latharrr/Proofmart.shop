import Prose, { Section } from "@/components/site/prose";

export const metadata = {
  title: "Contact · ProofMart",
  description: "How to reach the people behind ProofMart.",
};

// Contact details confirmed by the owner on 2026-10-25.
export default function ContactPage() {
  return (
    <Prose
      title="Contact"
      lede={
        <>
          <p>
            Write to <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a>. Say what it’s about in the subject line and include your account email so we can look it up.
          </p>
        </>
      }
    >
      <Section id="reach" title="Reach us">
        <div className="table">
          <table>
            <tbody>
              <tr>
                <th scope="row">Email</th>
                <td>
                  <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a>
                </td>
              </tr>
              <tr>
                <th scope="row">Post</th>
                <td>Deepanshu Lathar, Delhi 110002</td>
              </tr>
              <tr>
                <th scope="row">Security issues</th>
                <td>
                  <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a>, see <a href="/.well-known/security.txt">/.well-known/security.txt</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="data" title="Data and deletion requests">
        <p>
          To ask for a copy of your data, a correction, or the deletion of your account and its documents, write to <a href="mailto:deepanshulathar@gmail.com">deepanshulathar@gmail.com</a> from the
          email address on the account. Saved documents can also be deleted directly from Your reports at any time. The record and the stored file go together.
        </p>
      </Section>

      <Section id="response" title="How fast we answer">
        <p>We don&rsquo;t promise a response time. Everything that arrives is read, and urgent security reports go first.</p>
        <p>Last updated: 25 October 2026.</p>
      </Section>
    </Prose>
  );
}
