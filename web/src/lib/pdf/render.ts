/**
 * PDF drawing in the browser with pdf.js. It's also the only source of page
 * sizes: pdf-inspector returns text positions but never the page's own size,
 * and the report places its marks by dividing one by the other.
 */
import type { PDFDocumentProxy } from "pdfjs-dist";

export interface PageSize {
  widthPt: number;
  heightPt: number;
}

export interface OpenedPdf {
  pdf: PDFDocumentProxy;
  sizes: PageSize[];
}

export async function openPdf(data: ArrayBuffer): Promise<OpenedPdf> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  // pdf.js takes over the buffer it's given, so hand it a copy.
  const pdf = await pdfjs.getDocument({ data: data.slice(0) }).promise;
  const pages = await Promise.all(Array.from({ length: pdf.numPages }, (_, i) => pdf.getPage(i + 1)));
  const sizes = pages.map((page) => {
    const { width, height } = page.getViewport({ scale: 1 });
    return { widthPt: width, heightPt: height };
  });
  return { pdf, sizes };
}

/** Wide enough to stay sharp on a 2x screen at the report's widest page. */
const RASTER_WIDTH = 1520;

/** Draws one page. Returns what undoes it: phones run out of canvas memory long before 50 pages. */
export function drawPage(pdf: PDFDocumentProxy, pageNumber: number, canvas: HTMLCanvasElement): () => void {
  let stopped = false;
  let stop = () => {};
  void (async () => {
    const page = await pdf.getPage(pageNumber);
    if (stopped) return;
    const viewport = page.getViewport({ scale: RASTER_WIDTH / page.getViewport({ scale: 1 }).width });
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const task = page.render({ canvas, viewport });
    stop = () => task.cancel();
    await task.promise;
    canvas.dataset.drawn = "";
  })().catch(() => {}); // A cancelled draw rejects. A page that can't be drawn stays blank; its findings still read.
  return () => {
    stopped = true;
    stop();
    canvas.width = 0;
  };
}
