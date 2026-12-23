"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A <details> menu that also closes on Escape, on a click outside, and once something in it is chosen. */
export default function Menu({ label, summary, className = "", children }: { label: string; summary: ReactNode; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const menu = ref.current!;
    const onPointerDown = (e: PointerEvent) => {
      if (!menu.contains(e.target as Node)) menu.open = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !menu.open) return;
      menu.open = false;
      menu.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <details ref={ref} className={`menu ${className}`}>
      <summary aria-label={label}>{summary}</summary>
      <div className="menu-sheet" onClick={(e) => (e.target as Element).closest("a, button") && (ref.current!.open = false)}>
        {children}
      </div>
    </details>
  );
}
