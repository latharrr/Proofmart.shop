import type { MetadataRoute } from "next";

const BASE_URL = "https://proofmart.shop";

// Only public, unauthenticated routes — /documents and everything under
// /account redirect to /login for a signed-out visitor (and a crawler),
// so they don't belong in a sitemap.
const ROUTES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/check", changeFrequency: "monthly", priority: 0.9 },
  { path: "/developers", changeFrequency: "monthly", priority: 0.7 },
  { path: "/security", changeFrequency: "monthly", priority: 0.5 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2 },
  { path: "/refunds", changeFrequency: "yearly", priority: 0.2 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.2 },
  { path: "/login", changeFrequency: "yearly", priority: 0.3 },
  { path: "/signup", changeFrequency: "yearly", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.map((r) => ({ url: `${BASE_URL}${r.path}`, lastModified, changeFrequency: r.changeFrequency, priority: r.priority }));
}
