"use client";

import { useCallback, useEffect, useRef, useState, ViewTransition, type CSSProperties } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { drawPage, type OpenedPdf, type PageSize } from "@/lib/pdf/render";
import type { Coordinate } from "@/lib/verification/types";

/** One finding as it appears on the pages. */
export interface Mark {
  id: string;
  /** "ours" carries our recounted figure on pink; "look" is a yellow note. */
  tone: "ours" | "look";
  flag: string;
  title: string;
  /** Rows to run a strip across. The flag hangs off the first. */
  rows: Coordinate[];
  /** Other figures that went into the sum. */
  parts: Coordinate[];
}

/** A4, for the blank sheet shown until the file is open. */
const BLANK: PageSize = { widthPt: 595, heightPt: 842 };
/** Room for one flag, in points, before the next is pushed down. */
const FLAG_GAP = 25;

interface PageProps {
  number: number;
  size: PageSize;
  pdf: PDFDocumentProxy | null;
  marks: Mark[];
  active: string | null;
  onPick: (id: string) => void;
  onReach: (page: number) => void;
}

function Page({ number, size, pdf, marks, active, onPick, onReach }: PageProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(number === 1);

  useEffect(() => {
    const el = box.current!;
    const root = el.closest(".desk-pages");
    const drawn = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { root, rootMargin: "100% 0px" });
    const reached = new IntersectionObserver(([entry]) => entry.isIntersecting && onReach(number), { root, rootMargin: "-45% 0px -55% 0px" });
    drawn.observe(el);
    reached.observe(el);
    return () => {
      drawn.disconnect();
      reached.disconnect();
    };
  }, [number, onReach]);

  useEffect(() => {
    if (near && pdf) return drawPage(pdf, number, canvas.current!);
  }, [near, pdf, number]);

  const y = (pt: number) => `${(pt / size.heightPt) * 100}%`;
  const x = (pt: number) => `${(pt / size.widthPt) * 100}%`;
  const here = (spots: Coordinate[]) => spots.filter((s) => s.page === number && s.rect);

  const flags = marks
    .filter((m) => m.rows[0]?.page === number)
    .map((mark) => ({ mark, top: mark.rows[0].rect ? mark.rows[0].rect.y + mark.rows[0].rect.h / 2 : FLAG_GAP }))
    .sort((a, b) => a.top - b.top);
  const gap = Math.min(FLAG_GAP, size.heightPt / Math.max(1, flags.length));
  let last = -Infinity;
  for (const flag of flags) last = flag.top = Math.max(flag.top, last + gap);

  return (
    <div ref={box} className="pg" data-page={number} style={{ aspectRatio: `${size.widthPt} / ${size.heightPt}` }}>
      <div className="pg-paper">{near && pdf && <canvas ref={canvas} role="img" aria-label={`Page ${number} of the statement`} />}</div>
      {marks.map((mark) => (
        <div key={mark.id} data-tone={mark.tone} data-on={mark.id === active ? "" : undefined}>
          {here(mark.rows).map(({ rect }, i) => (
            <span key={i} className="strip" data-of={mark.id} style={{ top: y(rect!.y - 4), height: y(rect!.h + 8) }} />
          ))}
          {here(mark.parts).map(({ rect }, i) => (
            <span key={i} className="part" data-of={mark.id} style={{ top: y(rect!.y - 3), left: x(rect!.x - 4), width: x(rect!.w + 8), height: y(rect!.h + 6) }} />
          ))}
        </div>
      ))}
      {flags.map(({ mark, top }, i) => (
        <button
          key={mark.id}
          type="button"
          className="flag"
          data-tone={mark.tone}
          data-of={mark.id}
          aria-label={mark.title}
          aria-pressed={mark.id === active}
          style={{ top: y(top), "--i": i } as CSSProperties}
          onClick={() => onPick(mark.id)}
        >
          {mark.flag}
        </button>
      ))}
    </div>
  );
}

/**
 * The statement itself, every page in one scroll so the end of one page and
 * the start of the next can be seen together. While a check runs, the pink
 * recount sheet hunts for register over page 1; when it lands, only the
 * places where the two disagree are left, as flags on the page edge.
 */
export default function Desk({ opened, note, marks, active, onPick, busy }: { opened: OpenedPdf | null; note?: string; marks: Mark[]; active: string | null; onPick: (id: string) => void; busy: boolean }) {
  const pages = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(1);
  const reach = useCallback((page: number) => setCurrent(page), []);
  const sizes = opened?.sizes ?? [BLANK];

  // Bring everything the finding points at into view, or at least its flag.
  useEffect(() => {
    const view = pages.current!;
    const spots = active ? [...view.querySelectorAll(`[data-of="${CSS.escape(active)}"]`)].map((el) => el.getBoundingClientRect()) : [];
    if (!spots.length) return;
    const top = Math.min(...spots.map((s) => s.top));
    const bottom = Math.max(...spots.map((s) => s.bottom));
    const middle = bottom - top < view.clientHeight * 0.85 ? (top + bottom) / 2 : spots.at(-1)!.top;
    view.scrollTo({ top: view.scrollTop + middle - view.getBoundingClientRect().top - view.clientHeight * 0.46, left: view.scrollWidth });
  }, [active]);

  return (
    <div className="desk" data-busy={busy ? "" : undefined}>
      <div ref={pages} className="desk-pages" tabIndex={0} role="group" aria-label="The statement">
        {sizes.map((size, i) => {
          const page = <Page key={i} number={i + 1} size={size} pdf={opened?.pdf ?? null} marks={marks} active={active} onPick={onPick} onReach={reach} />;
          if (i > 0) return page;
          return (
            <ViewTransition key={i} name="sheet" share="sheet" default="none">
              <div className="desk-first">
                {page}
                <div className="over" aria-hidden="true" />
                {note && <p className="desk-note">{note}</p>}
              </div>
            </ViewTransition>
          );
        })}
      </div>
      {sizes.length > 1 && (
        <nav className="desk-map" aria-label="Pages">
          {sizes.map((_, i) => {
            const on = marks.filter((m) => m.rows[0]?.page === i + 1);
            const tone = on.some((m) => m.tone === "ours") ? "ours" : on.length ? "look" : undefined;
            return (
              <button
                key={i}
                type="button"
                data-tone={tone}
                aria-current={current === i + 1 ? "page" : undefined}
                aria-label={`Page ${i + 1}${on.length ? `, ${on.length} to look at` : ""}`}
                onClick={() => pages.current!.scrollTo({ top: pages.current!.querySelector<HTMLElement>(`[data-page="${i + 1}"]`)!.offsetTop - 24 })}
              >
                {i + 1}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
