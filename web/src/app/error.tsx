"use client";

import { useEffect } from "react";
import Bar from "@/components/site/bar";

/** Shown when a page fails to render or a server action (revoke, delete) throws. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <Bar cta={false} />
      <main id="main" className="lost">
        <div role="alert">
          <h1 className="t-1">That didn’t go through.</h1>
          <p className="lede">If you were deleting something or revoking a key, try again and check that it’s gone.</p>
          <button type="button" className="btn" onClick={retry}>
            Try again
          </button>
        </div>
      </main>
    </>
  );
}
