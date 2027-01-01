/**
 * v3.K crawl focus: the pages Google's crawl is concentrated on. This one list
 * drives the sitemap (vite.config.ts) and the homepage "priority" block. To put
 * a page back in the sitemap, add a row. Every other page stays live, indexable
 * and linked from /all-locations/ (footer); it just isn't in the sitemap.
 */
import { CALENDAR_SLUG, CALENDAR_YEAR } from "./calendar";

export interface PriorityPage {
  path: string;
  /** Anchor text on the homepage block. null = not linked there (the homepage itself). */
  label: string | null;
}

export const PRIORITY_PAGES: PriorityPage[] = [
  { path: "/", label: null },
  { path: "/mail-today/", label: "Is there mail today?" },
  { path: "/mail-tomorrow/", label: "Is there mail tomorrow?" },
  { path: "/banks-open-today/", label: "Are banks open today?" },
  { path: "/banks-open-tomorrow/", label: "Are banks open tomorrow?" },
  { path: "/mlk-day/", label: "Is MLK Day a bank holiday?" },
  { path: `/${CALENDAR_SLUG}/`, label: `${CALENDAR_YEAR} US federal holiday calendar (PDF, ICS)` },
  { path: "/usa/", label: "Is today a holiday in the USA?" },
  { path: "/india/bank-holiday/", label: "Is today a bank holiday in India?" },
];

export const PRIORITY_PATHS: string[] = PRIORITY_PAGES.map((p) => p.path);

/** v3.K: in-body links between closely related pages (today ↔ tomorrow pairs). */
export const RELATED: Record<string, { path: string; label: string }[]> = {
  "/mail-today/": [{ path: "/mail-tomorrow/", label: "Is there mail tomorrow?" }],
  "/mail-tomorrow/": [{ path: "/mail-today/", label: "Is there mail today?" }],
  "/banks-open-today/": [{ path: "/banks-open-tomorrow/", label: "Are banks open tomorrow?" }],
  "/banks-open-tomorrow/": [{ path: "/banks-open-today/", label: "Are banks open today?" }],
};
