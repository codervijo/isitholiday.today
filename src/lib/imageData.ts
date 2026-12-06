/**
 * v3.J — site images. images/holidays.csv is the single source: the generator
 * (scripts/gen_images.py) reads it to make public/images/*, the pages read it
 * (src/images.ts, via ?raw) and the sitemap reads it (vite.config.ts).
 * Only rows with publish=yes are shown anywhere.
 */
export const SITE = "https://isitholiday.today";
export const IMAGE_LICENSE = "https://creativecommons.org/licenses/by/4.0/";
export const IMAGE_LICENSE_PAGE = `${SITE}/about/#image-use`;
export const IMAGE_W = 1200;
export const IMAGE_H = 800;
export const OG_W = 1200;
export const OG_H = 630;

export interface SiteImage {
  /** "/images/x.webp" */
  src: string;
  /** "/images/og/x.jpg" */
  og: string;
  /** Page the image belongs to, "/christmas-eve/". */
  page: string;
  alt: string;
  caption: string;
}

/** Minimal RFC 4180 parser: quoted fields, doubled quotes, commas/newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim()));
}

export function parseImageCsv(text: string): SiteImage[] {
  const [header, ...rows] = parseCsv(text);
  const col = (name: string) => {
    const i = header.indexOf(name);
    if (i < 0) throw new Error(`images CSV: missing column ${name}`);
    return i;
  };
  const [file, page, alt, caption, publish] = ["filename", "page_url", "alt_text", "caption", "publish"].map(col);
  return rows
    .filter((r) => r[publish].trim().toLowerCase() === "yes")
    .map((r) => ({
      src: `/images/${r[file]}`,
      og: `/images/og/${r[file].replace(/\.webp$/, ".jpg")}`,
      page: r[page],
      alt: r[alt],
      caption: r[caption],
    }));
}

/** schema.org ImageObject for an image shown on its page. */
export function imageObjectSchema(img: SiteImage) {
  return {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    contentUrl: `${SITE}${img.src}`,
    url: `${SITE}${img.src}`,
    width: IMAGE_W,
    height: IMAGE_H,
    caption: img.caption,
    description: img.alt,
    license: IMAGE_LICENSE,
    acquireLicensePage: IMAGE_LICENSE_PAGE,
    creditText: "isitholiday.today",
    copyrightNotice: "isitholiday.today, CC BY 4.0",
    creator: { "@type": "Organization", name: "isitholiday.today", url: `${SITE}/` },
  };
}
