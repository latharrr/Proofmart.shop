import CopyButton from "@/components/site/copy-button";

const CURL = `curl https://proofmart.shop/v1/verify \\
  -H "Authorization: Bearer $PROOFMART_API_KEY" \\
  -F file=@statement.pdf`;

export default function CurlExample() {
  return <Code text={CURL} />;
}

/** Code to take away, with its copy button. */
export function Code({ text }: { text: string }) {
  return (
    <div className="code">
      <pre tabIndex={0}>
        <code>{text}</code>
      </pre>
      <CopyButton text={text} />
    </div>
  );
}
