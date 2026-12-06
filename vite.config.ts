/// <reference types="vite-react-ssg" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CALENDAR_SLUG, CALENDAR_YEAR, ICS_PATH, PDF_PATH, buildIcs, calendarRows } from "./src/lib/calendar";
import { buildCalendarPdf } from "./src/lib/calendarPdf";
import { lastmodFor } from "./src/lib/lastmod";
import { parseImageCsv } from "./src/lib/imageData";

const SITE = "https://isitholiday.today";

/**
 * <lastmod> = when the page's main content last changed (src/lib/lastmod.ts),
 * not the build time. No <changefreq>: Google ignores it, and "daily" was
 * false for content pages.
 */
/** v3.J: published images by page, from the same CSV the pages read. */
const IMAGE_BY_PAGE = new Map(
  parseImageCsv(readFileSync(path.resolve(__dirname, "images/holidays.csv"), "utf8")).map((i) => [i.page, i]),
);

function buildSitemapXml(urls: string[], now: Date): string {
  const entries = [...urls]
    .sort()
    .map((u) => {
      const img = IMAGE_BY_PAGE.get(u);
      const image = img ? `<image:image><image:loc>${SITE}${img.src}</image:loc></image:image>` : "";
      return `  <url><loc>${SITE}${u}</loc><lastmod>${lastmodFor(u, now).value}</lastmod>${image}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries}
</urlset>
`;
}

function urlsFromDist(distDir: string): string[] {
  const all = readdirSync(distDir, { recursive: true }) as string[];
  return all
    .filter((f) => typeof f === "string" && f.endsWith("index.html"))
    .map((f) => f.replace(/\\/g, "/"))
    .map((f) => (f === "index.html" ? "/" : `/${path.posix.dirname(f)}/`));
}

function devSitemapPlugin(): Plugin {
  return {
    name: "isit-sitemap-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/sitemap.xml", async (req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        try {
          const mod = await server.ssrLoadModule("/src/lib/data.ts");
          const pages = (mod as { PAGES: { slug: string }[] }).PAGES;
          const closures = (
            (await server.ssrLoadModule("/src/lib/closures.ts")) as { CLOSURE_PAGES: { slug: string }[] }
          ).CLOSURE_PAGES;
          const answers = (
            (await server.ssrLoadModule("/src/lib/answerPages.ts")) as { ANSWER_PAGES: { slug: string }[] }
          ).ANSWER_PAGES;
          const holidays = (
            (await server.ssrLoadModule("/src/lib/holidayPages.ts")) as { HOLIDAY_DEFS: { slug: string }[] }
          ).HOLIDAY_DEFS;
          const urls = [
            "/",
            ...answers.map((p) => `/${p.slug}/`),
            "/holiday-checker/",
            ...closures.map((p) => `/${p.slug}/`),
            ...holidays.map((p) => `/${p.slug}/`),
            `/${CALENDAR_SLUG}/`,
            "/religious-holiday-today/",
            "/all-locations/",
            "/about/",
            "/privacy/",
            "/terms/",
            ...pages.map((p) => `/${p.slug}/`),
          ];
          res.setHeader("Content-Type", "application/xml; charset=utf-8");
          res.end(buildSitemapXml(urls, new Date()));
        } catch (err) {
          next(err as Error);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devSitemapPlugin()],
  // One instant shared by the SSR pass and the client bundle, so the first
  // client render reproduces the static HTML exactly. See src/lib/today.ts.
  // Pinned in the env so a second evaluation of this config in the same build
  // (client + SSR passes) cannot mint a different instant.
  define: {
    __BUILD_TIME__: JSON.stringify((process.env.BUILD_TIME ??= new Date().toISOString())),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
    port: 8080,
  },
  ssgOptions: {
    script: "async",
    dirStyle: "nested",
    onFinished: async (dir) => {
      // CF Pages serves dist/404.html with status 404 for unknown paths. Without
      // it, unknown URLs fall back to index.html with 200 (soft 404).
      const nested404 = path.join(dir, "404", "index.html");
      if (existsSync(nested404)) {
        renameSync(nested404, path.join(dir, "404.html"));
        rmSync(path.join(dir, "404"), { recursive: true, force: true });
      }
      const builtAt = new Date(process.env.BUILD_TIME ?? Date.now());
      writeFileSync(path.join(dir, "sitemap.xml"), buildSitemapXml(urlsFromDist(dir), builtAt));
      // v3.D calendar downloads, generated from the same sourced data as the page.
      const stamp = process.env.BUILD_TIME ?? new Date().toISOString();
      const rows = calendarRows(CALENDAR_YEAR);
      writeFileSync(path.join(dir, ICS_PATH.slice(1)), buildIcs(rows, CALENDAR_YEAR, stamp));
      writeFileSync(path.join(dir, PDF_PATH.slice(1)), await buildCalendarPdf(rows, CALENDAR_YEAR, stamp.slice(0, 10)));
    },
  },
});
