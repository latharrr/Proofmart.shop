"use client";

import { useState, useTransition } from "react";
import SecretReveal from "@/components/account/secret-reveal";
import { createApiKey } from "./actions";

// The raw key only ever lives in this component's state: never in a URL, a
// cookie, or anywhere it could end up logged.
export default function CreateKeyForm() {
  const [name, setName] = useState("");
  const [key, setKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (key) {
    return (
      <SecretReveal title="Copy your new key now." secret={key} what="key" envName="PROOFMART_API_KEY" onDone={() => setKey(null)}>
        This is the only time you’ll see it. We keep a one-way hash, not the key, so if it’s lost, revoke it and create another.
      </SecretReveal>
    );
  }

  return (
    <form
      className="maker"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await createApiKey(name);
          if ("error" in result) setError(result.error);
          else {
            setKey(result.rawKey);
            setName("");
          }
        });
      }}
    >
      <div className="field">
        <label htmlFor="key-name">Name a new key after where it will run</label>
        <input
          id="key-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="production"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "key-error" : undefined}
        />
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Creating" : "Create key"}
      </button>
      {error && (
        <p id="key-error" role="alert" className="alert" data-tone="error">
          {error}
        </p>
      )}
    </form>
  );
}
