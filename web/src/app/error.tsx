"use client";

import { useEffect } from "react";
import RollPill from "@/components/motion/roll-pill";

/** Shown when a page fails to render or a server action (revoke, delete) throws. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="pm-wrap" style={{ paddingBlock: "96px" }}>
      <div className="pm-acct-notice" role="alert">
        <p className="pm-acct-notice-title">That didn&apos;t go through.</p>
        <p className="pm-acct-hint">
          Your last action may not have been saved. If you were revoking a key or deleting something, reload and check that it is gone.
        </p>
        <RollPill onClick={retry} variant="secondary" size="sm">
          Reload
        </RollPill>
      </div>
    </main>
  );
}
