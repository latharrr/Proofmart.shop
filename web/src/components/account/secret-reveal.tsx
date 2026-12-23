"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import CopyButton from "@/components/site/copy-button";

/**
 * The one time a new key or signing secret can be seen. It stays masked until
 * asked for, so a shared screen doesn't give it away, and closing it before
 * anything was copied asks first.
 */
export default function SecretReveal({ title, children, secret, what, envName, onDone }: { title: string; children: ReactNode; secret: string; what: string; envName: string; onDone: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => heading.current?.focus(), []);

  return (
    <section className="secret" data-testid="secret-reveal">
      <h2 ref={heading} tabIndex={-1} className="t-3">
        {title}
      </h2>
      <p>{children}</p>
      <div className="secret-value">
        {shown ? <code>{secret}</code> : <code aria-hidden="true">{"•".repeat(Math.min(secret.length, 40))}</code>}
        {!shown && (
          <button type="button" className="textbtn" onClick={() => setShown(true)}>
            Show the {what}
          </button>
        )}
      </div>
      <div className="row">
        <CopyButton text={secret} label={`Copy the ${what}`} className="btn" onCopied={() => setCopied(true)} />
        <CopyButton text={`export ${envName}=${secret}`} label="Copy as a shell line" className="btn btn-line" onCopied={() => setCopied(true)} />
        <button
          type="button"
          className="textbtn"
          onClick={() => {
            if (copied || window.confirm("You haven’t copied it yet. Once you close this it can’t be shown again. Close anyway?")) onDone();
          }}
        >
          I’ve saved it
        </button>
      </div>
    </section>
  );
}
