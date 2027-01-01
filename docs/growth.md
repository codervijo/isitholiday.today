# Growth Log — isitholiday.today

> **What this file is for:** an honest, append-only log of growth experiments
> on this site — what was tried, what was measured, what happened. The data
> source is GSC; this file narrates *why*. Future-you (or future-Claude)
> reads this when deciding what to try next, both on this site and on
> related sister sites.

## How to use this (workflow — re-read this when you forget)

**Add an entry whenever you do something growth-relevant.** That includes:
shipping new content, structural SEO changes (sitemap, schema, redirects,
internal linking), tech changes that affect crawl/indexing, marketing
pushes, backlink campaigns. *Not* every code commit — just things you'd
want to point at when GSC numbers move (or fail to).

**Each entry is a hypothesis you can be wrong about.** Commit to a
measurable KPI and an observation window before acting — otherwise "did
this work?" is just a feeling.

### Lifecycle of one entry

1. **Day of action** — append a new dated H2 with `Status: active`, the
   hypothesis, the KPI you'll watch, current baseline numbers, what you
   did, and the date to review (default: today + 28 days, matching GSC's
   reporting window).
2. **Review day** — pull current GSC numbers, compute delta vs baseline.
   Fill in **Result** and **Learning**. Set **Status** to `shipped` (worked,
   keep going), `failed` (didn't pay off, abandon), or extend the review
   another window if results are ambiguous.
3. **Never rewrite older entries.** Wrong hypotheses are the most valuable
   data — they tell you what NOT to repeat on the next site. Append, don't
   edit.

### Where to get the numbers

```bash
cd ~/work/projects/sites/portfolio && make run ARGS="gsc sync"
```

Then read the row for `isitholiday.today`. Or pull from
https://search.google.com/search-console directly.

### Format

```
## YYYY-MM-DD — <one-line hypothesis or action>
- **Status:** active | testing | shipped | failed | abandoned
- **KPI:** <what GSC metric / query / page>
- **Baseline:** <numbers at start>
- **Action:** <what was done; 1-2 lines>
- **Result:** <numbers after window; "TBD — review YYYY-MM-DD" until then>
- **Learning:** <why it worked / didn't; what to try next; "TBD" until reviewed>
```

---

## 2026-05-09 — site scaffolded; growth log started
- **Status:** active
- **KPI:** any GSC traffic — clicks, impressions, indexed-page count
- **Baseline:** 0 clicks / 0 impressions (just deployed)
- **Action:** project scaffolded via `portfolio new bootstrap`; first deploy
  pending. After deploy: verify in GSC as `sc-domain:isitholiday.today` and submit
  the sitemap.
- **Result:** reviewed 2026-11-26 (late). GSC 2026-05-10 → 2026-06-06: 56
  impressions / 0 clicks / avg position 66.6.
- **Learning:** the site got indexed and seen, but client-rendered pages
  ranked nowhere useful; this led to the v2 indexability tier.

## 2026-09-15 — v2.B–v2.E: static HTML, sitemap, trailing slashes, crawl plumbing (logged 2026-11-26)
- **Status:** failed
- **KPI:** GSC impressions / clicks / position (28d), indexed URLs
- **Baseline:** 299 impressions / 0 clicks / position 82.5, GSC 28d as of
  2026-09-15 (as recorded in `docs/prd.md`; re-pulled 2026-11-26 the same
  window 2026-08-19 → 2026-09-15 reads 368 / 0 / 82.5)
- **Action:** prerendered HTML, sitemap + robots, trailing-slash canonicals,
  meta robots, real 404.
- **Result:** 2026-09-16 → 2026-10-13: 264 impressions / 0 clicks / position
  80.0. No gain.
- **Learning:** fixing crawlability alone didn't move traffic on a
  low-authority site with thin pages; content and targeted, low-difficulty
  intents are the lever (→ v2.G/v2.H/v3).

## 2026-11-26 — US answer, closure and per-holiday pages + golden content + structured data
- **Status:** failed
- **KPI:** indexed URLs (URL Inspection), 28d impressions / clicks / position,
  impressions on the v3.A target queries (is today a bank holiday, are banks
  open tomorrow, is veterans day a bank holiday, is there mail tomorrow, what
  religious holiday is today, 2027 federal holiday calendar)
- **Baseline:** 3 of 34 sitemap URLs indexed (2026-11-26); GSC 2026-10-26 →
  2026-11-22: 218 impressions / 0 clicks / position 63.9; nearly all
  impressions on `/`.
- **Action:** v2.G closure pages, v2.H answer pages, v3.B–v3.F (tomorrow
  pages, 9 per-holiday pages, 2027 calendar + PDF/ICS, religious page, state
  institutions), v2.J golden content, v2.K legal pages, v2.L structured data,
  accurate lastmod; IndexNow + sitemap resubmitted after each deploy.
- **Result:** reviewed 2027-01-01 (late). GSC 2026-12-03 → 2026-12-30:
  1,632 impressions / 1 click / position 76.9 (prior 28d 2026-11-05 →
  12-02: 373 / 0 / 68.8). All but 2 impressions on `/`; 950 queries, 1
  in the top 10. Only click: "is today a holiday" → `/` (2026-12-11).
  URL Inspection, all 43 sitemap URLs: still 3 indexed (`/`, `/usa/`,
  `/india/bank-holiday/`, last crawled 2026-12-28/29); 32 "Discovered –
  currently not indexed", 6 "URL is unknown", 2 "Crawled – currently not
  indexed" (`/india/` 2026-07-16, `/usa/texas/` 2026-10-01). None of the
  pages this entry shipped has been crawled. v3.A target queries: only "is
  today a bank holiday" shows (84 impressions, position 73.4); the other 5
  have 0 impressions.
- **Learning:** the new pages can't have helped because Google never fetched
  them; the impression rise is `/` alone, on "is today a holiday" variants
  at position ~77, where no one clicks. It started ~2026-11-29 and peaked
  2026-12-25 → 12-30, so seasonal demand explains at least part of it; the
  change can't be credited to this entry. Confirms the 2026-12-05
  diagnosis: more on-page work won't move these numbers until Google crawls
  the pages.

## 2026-12-05 — indexing diagnosis: crawl starvation, not page quality
- **Status:** active
- **KPI:** indexed URLs and "last crawled" per URL (URL Inspection, all
  sitemap URLs); real (non-spam) referring domains.
- **Baseline (URL Inspection, all 43 sitemap URLs, 2026-12-05):** 3 indexed
  (`/`, `/usa/`, `/india/bank-holiday/`); 27 "Discovered – currently not
  indexed" and 11 "URL is unknown to Google", none of them ever crawled;
  1 "Crawled – currently not indexed" (`/usa/texas/`, last crawl 2026-10-01,
  before v2 thickening); 1 soft 404 (`/india/`, crawl 2026-07-19).
- **Action:** diagnosis only — no site change. Data collected:
  - **On-page vs indexing:** no factor separates indexed from never-crawled
    pages. Every page: 0 images, 39–42 internal inbound links, in sitemap;
    word counts overlap (indexed 874–1,114; never-crawled 221–1,390).
    `og:image` is `favicon.svg` (SVG; most consumers can't render it).
  - **Duplication (8-word shingles, dist/ of 2026-11-26):** state/country
    pages distinct (nearest-sibling Jaccard ≤0.27, 73–81% non-boilerplate);
    7 holiday pages template-heavy (0.48–0.60); today/tomorrow answer pairs
    near-duplicate (banks 0.69, mail 0.68, next-holiday vs tomorrow 0.63).
  - **SERPs (10 v3.A target queries, US desktop, cloro via Treg):** AI
    Overview on all 10. Top 5 held mostly by official/high-authority sites
    (Fed, USPS, OPM, courts, timeanddate, usnews); median competitor DR
    72–92. Our pages are longer than the top-5 median on 8 of 10 queries;
    no top-5 page uses its exact query phrase, so keyword-count matching
    (Kyle Roof / POP method) has nothing to match. Low-authority winners
    exist: istheremailtoday.com (DR 1.3, 75 RDs) #5 "is there mail
    tomorrow"; timeclick.com (DR 36) #1 "is tomorrow a holiday".
  - **Authority:** Ahrefs DR 1.6. DataForSEO: 41 referring root domains —
    1 real (lamill.io, first seen 2026-11-30), 40 automated spam (spam
    score 60–75, rank 0; casino ×8, pharma ×1, generic auto-blogs ×31),
    first seen 2026-07-03 → 2026-12-05, 12 new since 2026-11-27.
  - Raw data: SERP/competitor tables were in the session scratchpad
    (not kept in the repo).
- **Result:** reviewed 2027-01-01. Unchanged: 38 of 43 sitemap URLs never
  crawled (32 Discovered, 6 unknown); the same 3 indexed; no URL newly
  crawled since 2026-12-05. Google's crawl in December went to the 3
  indexed URLs only. Referring domains (SE Ranking via Treg, 2027-01-01):
  2 — lamill.io (first seen 2026-08-10) and one junk domain (first seen
  2026-12-06); SE Ranking's index is smaller than DataForSEO's, so this is
  not comparable with the 41 above. No new real links. ↷ GSC Manual Actions
  not checked (no API for it).
  Crawl-block check (2027-01-01): sitemap last read 2026-12-25, 0 errors,
  37 of 43 URLs tied to it (the other 6 "unknown" despite being listed);
  robots.txt allows Googlebot; pages serve 200 in ~0.24 s with
  `index,follow` and self canonicals; `/`, `/usa/` and
  `/india/bank-holiday/` each link to all 42 other URLs in plain HTML;
  Cloudflare security at defaults. ↷ Cloudflare per-request Googlebot logs
  not checked (token lacks Zone Analytics). Nothing technical blocks the
  crawl. Google knows every URL and chooses not to fetch it. This is now
  the site's biggest hurdle; state/country build-outs wait on it.
- **Learning:** the blocker is crawl demand (site-level trust/authority),
  not content: Google hasn't fetched 38 of 40 non-indexed URLs, so on-page
  quality can't be what's holding them. Once crawled, the weak spots are
  the near-duplicate today/tomorrow pairs and template-heavy holiday pages,
  plus no images and no visible "updated" date. Next lever to test: real
  external links. Check GSC Manual Actions before anything else touches
  the spam links (disavow only if there is a manual action).

## 2026-12-05 — v3.H + v3.I: seasonal answers + store hours on the homepage
- **Status:** failed
- **KPI:** GSC impressions/clicks on `/` and on `/christmas-eve/`, `/christmas/`,
  `/new-years-eve/`, `/new-years-day/` for closure + store queries ("is the post
  office open on christmas eve", "are banks open on new years eve", "is walmart
  open on christmas eve", …); crawl state of those 4 URLs (URL Inspection).
- **Baseline:** the 4 pages never crawled (3 "Discovered", `/new-years-day/`
  unknown); `/` has 0 clicks, impressions only on head terms at position 28–90
  (GSC 90d to 2026-12-02).
- **Action:** homepage "Coming up" section with direct bank / Post Office / mail /
  NYSE answers + store lines for the next 45 days, 3 links to each day's page;
  store-hours tables + FAQ (6 chains, first-party sources) on the 4 closure pages.
- **Result:** reviewed 2027-01-01 with GSC data to 2026-12-30 (Christmas
  covered; Dec 31 / Jan 1 not yet published). The 4 closure pages: never
  crawled (3 Discovered, `/new-years-day/` unknown), 0 impressions. `/`
  since 2026-12-06: 1,461 impressions / 1 click / position 77.0. Closure
  and mail queries on `/`: 9 queries, 11 impressions, position 50–70, all
  "today" wording ("is today post office holiday"); 0 impressions on any
  Christmas, New Year or store query (Walmart, Target, Costco, …).
- **Learning:** the homepage bet failed. Google recrawled `/` (last
  2026-12-28), but the "Coming up" section didn't rank `/` for seasonal or
  store queries: `/` is ranked as a generic "is today a holiday" page at
  position ~77, too weak to pick up long-tail dated queries from one
  section. Store hours on uncrawled pages can't be tested. Dated seasonal
  wins need pages Google actually crawls, which comes back to authority.
