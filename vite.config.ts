/// <reference types="vite-react-ssg" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CALENDAR_YEAR, ICS_PATH, PDF_PATH, buildIcs, calendarRows, federalYearTable } from "./src/lib/calendar";
import { buildCalendarPdf } from "./src/lib/calendarPdf";
import { lastmodFor } from "./src/lib/lastmod";
import { parseImageCsv } from "./src/lib/imageData";
import { PRIORITY_PATHS } from "./src/lib/priority";
import { todayIn } from "./src/lib/today";
import { US_TZ } from "./src/lib/usAnswers";

const SITE = "https://isitholiday.today";

// One instant shared by the SSR pass and the client bundle (src/lib/today.ts).
// Pinned in the env so a second evaluation of this config in the same build
// (client + SSR passes) cannot mint a different instant.
const BUILD_TIME_ISO = (process.env.BUILD_TIME ??= new Date().toISOString());

// v3.K: the homepage federal table shows the current US Eastern year. Fail the
// build here, with the fix in the message, if OPM dates for it aren't in the data.
federalYearTable(Number(todayIn(US_TZ, new Date(BUILD_TIME_ISO)).slice(0, 4)));

/**
 * v3.K: the sitemap lists only PRIORITY_PATHS (src/lib/priority.ts); every
 * other page stays live and linked from /all-locations/.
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
          const urls = PRIORITY_PATHS;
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
  // Build instant: see BUILD_TIME_ISO above.
  define: {
    __BUILD_TIME__: JSON.stringify(BUILD_TIME_ISO),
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
      const emitted = new Set(urlsFromDist(dir));
      const missing = PRIORITY_PATHS.filter((u) => !emitted.has(u));
      if (missing.length) throw new Error(`src/lib/priority.ts lists pages the build didn't emit: ${missing.join(", ")}`);
      writeFileSync(path.join(dir, "sitemap.xml"), buildSitemapXml(PRIORITY_PATHS, builtAt));
      // v3.L: build stamp for the freshness check (.github/workflows/build-freshness.yml).
      writeFileSync(
        path.join(dir, "build.json"),
        JSON.stringify({ builtAt: BUILD_TIME_ISO, commit: process.env.CF_PAGES_COMMIT_SHA ?? null }) + "\n",
      );
      // v3.D calendar downloads, generated from the same sourced data as the page.
      const stamp = process.env.BUILD_TIME ?? new Date().toISOString();
      const rows = calendarRows(CALENDAR_YEAR);
      writeFileSync(path.join(dir, ICS_PATH.slice(1)), buildIcs(rows, CALENDAR_YEAR, stamp));
      writeFileSync(path.join(dir, PDF_PATH.slice(1)), await buildCalendarPdf(rows, CALENDAR_YEAR, stamp.slice(0, 10)));
    },
  },
});
