"use client";

import { useRouter } from "next/navigation";
import { holdFiles } from "./held-files";
import { useFileDrop } from "./use-file-drop";

/** Lets someone drop a statement anywhere on the page and get straight to its check. */
export default function DropAnywhere() {
  const router = useRouter();
  const over = useFileDrop((files) => {
    holdFiles(files);
    router.push("/check");
  });
  return (
    <div className="catch" data-over={over ? "" : undefined} aria-hidden="true">
      <p className="t-1">Let go. We’ll add it up.</p>
    </div>
  );
}
