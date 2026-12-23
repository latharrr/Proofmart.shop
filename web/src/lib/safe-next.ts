/** Where to land after signing in. Only a path on this site; anything that could leave it falls back. */
export function safeNext(raw: unknown, fallback = "/documents"): string {
  if (typeof raw !== "string" || !raw.startsWith("/")) return fallback;
  try {
    // The URL parser strips tabs and resolves "\" and "/./", so check what a browser would really open.
    const url = new URL(raw, "http://here");
    if (url.origin !== "http://here" || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
