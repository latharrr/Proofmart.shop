"use client";

import { useEffect, useRef, useState } from "react";

/** Catches files dropped or pasted anywhere in the window. True while a file is being dragged over it. */
export function useFileDrop(onFiles: (files: File[]) => void): boolean {
  const [over, setOver] = useState(false);
  const latest = useRef(onFiles);
  useEffect(() => {
    latest.current = onFiles;
  });

  useEffect(() => {
    let gone: ReturnType<typeof setTimeout>;
    const dragover = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      setOver(true);
      // Browsers repeat dragover for as long as the drag lasts, so silence means it left. Counting enter/leave flickers in Safari.
      clearTimeout(gone);
      gone = setTimeout(() => setOver(false), 500);
    };
    const drop = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      clearTimeout(gone);
      setOver(false);
      if (e.dataTransfer.files.length) latest.current([...e.dataTransfer.files]);
    };
    const paste = (e: ClipboardEvent) => {
      if (e.clipboardData?.files.length) latest.current([...e.clipboardData.files]);
    };
    window.addEventListener("dragover", dragover);
    window.addEventListener("drop", drop);
    window.addEventListener("paste", paste);
    return () => {
      clearTimeout(gone);
      window.removeEventListener("dragover", dragover);
      window.removeEventListener("drop", drop);
      window.removeEventListener("paste", paste);
    };
  }, []);

  return over;
}
