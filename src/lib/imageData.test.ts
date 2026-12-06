import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseCsv, parseImageCsv } from "./imageData";
import { HOLIDAY_DEFS } from "./holidayPages";
import { CLOSURE_PAGES } from "./closures";

const ROOT = path.resolve(__dirname, "../..");
const csv = readFileSync(path.join(ROOT, "images/holidays.csv"), "utf8");

describe("parseCsv", () => {
  it("handles quotes, doubled quotes, commas and CRLF", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\n')).toEqual([["a", "b"], ["x, y", 'say "hi"']]);
  });
});

describe("images/holidays.csv", () => {
  const images = parseImageCsv(csv);

  it("one published image per holiday and closure page, no duplicates", () => {
    const pages = [...HOLIDAY_DEFS.map((d) => `/${d.slug}/`), ...CLOSURE_PAGES.map((p) => `/${p.slug}/`)].sort();
    expect(images.map((i) => i.page).sort()).toEqual(pages);
  });

  it("every published image exists as WebP + OG JPEG in public/", () => {
    for (const i of images) {
      expect(existsSync(path.join(ROOT, "public", i.src)), i.src).toBe(true);
      expect(existsSync(path.join(ROOT, "public", i.og)), i.og).toBe(true);
    }
  });

  it("every row has alt text and a source", () => {
    const [header, ...rows] = parseCsv(csv);
    const src = header.indexOf("source_ref");
    for (const r of rows) expect(r[src]).toMatch(/^https:\/\//);
    for (const i of images) expect(i.alt.length).toBeGreaterThan(20);
  });
});
