"use client";

import { useState, useTransition } from "react";
import SecretReveal from "@/components/account/secret-reveal";
import { createWebhook } from "./actions";

// Like the API key form: the signing secret is shown once and only ever held in local state.
export default function CreateWebhookForm({ used, limit }: { used: number; limit: number }) {
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (secret) {
    return (
      <SecretReveal title="Copy the signing secret now." secret={secret} what="secret" envName="PROOFMART_WEBHOOK_SECRET" onDone={() => setSecret(null)}>
        Your address is live. Each delivery is signed with this secret, so check the signature before you trust the body. This is the only time you’ll see it. If it’s lost, delete the address and add it again.
      </SecretReveal>
    );
  }

  if (used >= limit) return <p className="alert">You’ve reached the limit of {limit} addresses. Delete one to add another.</p>;

  return (
    <form
      className="maker"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await createWebhook(url);
          if ("error" in result) setError(result.error);
          else {
            setSecret(result.secret);
            setUrl("");
          }
        });
      }}
    >
      <div className="field">
        <label htmlFor="hook-url">A public address on your server</label>
        <input
          id="hook-url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://api.example.com/proofmart"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "hook-error" : undefined}
        />
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Adding" : "Add address"}
      </button>
      {error && (
        <p id="hook-error" role="alert" className="alert" data-tone="error">
          {error}
        </p>
      )}
    </form>
  );
}
