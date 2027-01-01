# AI Agent Context — isitholiday.today

## What this project is
A programmatic-SEO site that answers one high-frequency query: *"Is today a holiday in [location]?"* — across countries, states, and holiday types (public / bank / school). Static-first, deployed to Cloudflare Pages. Goal: traffic capture via many pSEO pages, not SaaS.

## Stack — locked in
- Vite **^6.3.5** (Cloudflare Pages Wrangler refuses Vite < 6 — non-negotiable)
- React 18 + TypeScript
- `@vitejs/plugin-react-swc` ^3.11
- Tailwind 3 + shadcn/ui (Radix primitives) + lucide-react
- React Router 6
- TanStack Query 5
- react-helmet-async (head tags)
- pnpm 9 (no npm, no bun — `bun.lock`/`bun.lockb`/`package-lock.json` are gitignored)
- Vitest 3 (pure-function tests, node env)

**Do NOT use:** Astro+MUI (SSR `createTheme` crashes on CJS/ESM interop — abandoned, do not retry); `lovable-tagger` (pins Vite 5); Tailwind 4 (shadcn templates target Tailwind 3).

## Project structure
- `src/main.tsx` — `BrowserRouter` + `QueryClientProvider` + `HelmetProvider`
- `src/App.tsx` — `<Routes>`: `/`, `/holiday-checker`, `/:country`, `/:country/:state`, `*`
- `src/index.css` — Tailwind base/components/utilities + shadcn CSS variables
- `src/components/Calculator.tsx` — single source-of-truth holiday-answer widget (props for prefill)
- `src/components/Layout.tsx`, `Seo.tsx`, `NavLink.tsx` — shared shells (v3.K removed the site-wide `InternalLinks` list; the full list is `/all-locations/` only)
- `src/components/ui/` — shadcn primitives (`button`, `card`, `input`, `label`, `select`)
- `src/lib/holiday.ts` — pure `getTodayHoliday()` calc; no UI
- `src/lib/holidays.ts` — typed holiday seed data (India + USA)
- `src/lib/data.ts` — `PAGES: SeoPage[]` (slug, title, h1, description, directAnswer, prefill). Add new pSEO pages here — no code changes
- `src/lib/utils.ts` — `cn()` helper
- `src/pages/` — `Index`, `CalculatorPage`, `SeoPageRoute`, `NotFound`
- `src/test/setup.ts` + `src/lib/holiday.test.ts`
- `public/` — robots.txt, favicon.svg
- `genai/` — Lovable reference scaffold; **gitignored**, kept on disk for reference only

## How to build / install / test — docker only
**Do not run `pnpm` (or `npm`/`node`) from the host.** The build environment lives in the parent `sites/` Docker image (`sites1:latest`, built from `../Dockerfile`, Volta-managed Node 18.17.1 + pnpm). The host may have a different Node/pnpm — keep them out of this project.

The parent `sites/` directory mounts at `/usr/src/app` inside the container. The interactive entrypoint is `make buildsh` (from `../`), which runs `dev_container.sh` and drops you into a shell. For agent / scripted use, run one-off commands non-interactively against the same image and mount:

```bash
# from the host, but executing inside the sites1 container:
docker run --rm -v /home/vijo/work/projects/sites:/usr/src/app sites1 \
  bash -c 'cd /usr/src/app/isitholiday.today && pnpm install && pnpm build && pnpm test'
```

Inside the container, the parent Makefile targets are also available (they require `IS_DOCKER=yes`, which is true via `/.dockerenv`):
- `make test proj=isitholiday.today` — `pnpm install` → `pnpm build` → `pnpm test`
- `make run proj=isitholiday.today` — `pnpm install` → `pnpm dev` (port 8080)

Project-local scripts (run with `pnpm <script>` inside the container):
- `dev` — vite dev server on :8080
- `build` — `tsc -b && vite build` → `dist/`
- `preview` — serve `dist/` locally
- `test` — `vitest run` (run-once)

If the `sites1` image is missing, build it first with `make buildsh` from `../` (interactive — needs a real terminal) or `docker build -t sites1 ..` from this repo's parent.

## Key conventions
- All holiday math lives in `src/lib/holiday.ts` as a pure function. Calculator.tsx is a thin UI shell — never inline math in components.
- pSEO pages are data-driven via `src/lib/data.ts` + `src/pages/SeoPageRoute.tsx`. To add a page, append an entry — do not create a new route file.
- shadcn-style: `src/components/ui/` uses `class-variance-authority` + `tailwind-merge`. Primitives may use `@radix-ui/*` (Select, Label).
- Path alias `@/` maps to `src/`.
- Each rendered page must include: `<title>`, meta description, canonical, OG tags, H1, direct-answer paragraph, the calculator, and ≥3 internal links to siblings.

## Cloudflare Pages — known traps
1. **Submodule clone failure.** Cloudflare clones with `--recurse-submodules`. If any subdir has its own `.git` and is registered as gitlink (mode 160000) in this repo's index without a matching `.gitmodules`, the clone hard-fails: `"error occurred while updating repository submodules"`. Fix: gitignore the dir AND `git rm --cached <path>`. Verify with `git ls-tree -r HEAD | awk '$2 == "commit"'` (must be empty).
2. **Vite version floor.** Wrangler refuses Vite < 6. Stay on `vite ^6.x`.
3. **Frozen lockfile.** CI runs `pnpm install --frozen-lockfile`. Whenever `package.json` changes, regenerate `pnpm-lock.yaml` locally and commit it in the same change.
4. **Stale src/ from prior scaffolds.** If you swap stacks, fully clean root-owned leftovers (`node_modules`, `pnpm-lock.yaml`, `.astro`, stray `src/env.d.ts`).

## Prompt history — `docs/Prompts.md`
After a feature ships successfully (commit lands, build green, acceptance criteria met), append the prompt that drove it to `docs/Prompts.md`. Format: `## YYYY-MM-DD — <short title>` followed by the prompt text and a brief `**Outcome:**` line. Capture only the prompts behind real features, scaffolds, or reusable templates — not every chat, not exploratory questions, not bug-fix back-and-forth. The goal is a durable record of the prompts that produced shipped work.

## Deployment
- **Production domain:** `https://isitholiday.today` (DNS pointed at this Cloudflare Pages project).
- **Host:** Cloudflare Pages, auto-deploying on every push to `main` of `github.com:codervijo/isitholiday.today` (no `wrangler.toml` in repo — CF auto-detects the Vite preset and runs `pnpm install && pnpm build`, publishing `dist/`).
- **"Today" is a build-time value.** Pages are prerendered, so the answer in the HTML is the date of the last build, computed per scope timezone (`src/lib/today.ts`). The SSR pass and first client render share `__BUILD_TIME__` (no hydration mismatch); a post-mount effect advances visitors to the live clock. Never call `new Date()` in render code — use `useNow()` / `BUILD_TIME`.
- **Rebuild alert (v3.L):** `.github/workflows/build-freshness.yml` checks `https://isitholiday.today/build.json` every 3 h and fails (GitHub emails the repo owner) when the live build is ≥ 12 h old. `build.json` is written in `vite.config.ts` `onFinished`.
- **Scheduled rebuild:** a cron-only Worker (`workers/daily-rebuild/`, source of record) POSTs a Pages deploy hook just after midnight IST, ET and PT. It holds only the hook URL as a `DEPLOY_HOOK` secret, never an API token. Without it, crawled HTML freezes at the last push.
- **Production canonical (hardcoded):** `https://isitholiday.today` in `src/components/Seo.tsx`. If the production domain ever moves, update that constant — every page's `<link rel="canonical">` and `og:url` is derived from it.

### Smoke test after a push
```bash
curl -sIL https://isitholiday.today/ | head -3                          # expect 200 OK
curl -sI  https://isitholiday.today/india/kerala/ | head -1            # expect 200 (no-slash form 308s)
curl -s   https://isitholiday.today/india/kerala/ | grep '<h1'          # expect rendered H1, not empty shell
curl -s   https://isitholiday.today/sitemap.xml | grep -c '<loc>'       # expect 43 (PAGES + home + checker + ANSWER_PAGES + CLOSURE_PAGES + HOLIDAY_DEFS + calendar + religious) + about/privacy/terms/all-locations + 5 UK/Canada = 43
curl -sL  https://isitholiday.today/robots.txt | tail -3                # expect Sitemap: line
```

### Known issues / follow-ups
- **Trailing slashes (fixed 2026-09-15).** CF Pages serves nested `dist/<path>/index.html` at `/<path>/` and 308-redirects `/<path>`. GSC flagged the no-slash canonicals/sitemap URLs as "Page with redirect". All canonicals (`Seo.tsx` via `withTrailingSlash()` in `src/lib/utils.ts`), sitemap `<loc>`s, JSON-LD URLs, and internal `<Link to>`s now use the slashed form. `ssg-output.seo.test.ts` fails on any unslashed internal href — keep new links slashed.
- **CF Managed Content in robots.txt.** CF prepends an AI-bot block (Amazonbot, ClaudeBot, GPTBot, etc.) above our `public/robots.txt` content. Googlebot is still allowed; our `Sitemap:` line is preserved at the bottom. If the prepend interferes with anything later, it's configurable in the CF Pages dashboard ("AI Audit" / "Block AI Crawlers").

## Out of scope / don't touch
- `genai/` — Lovable reference scaffold, gitignored. Don't modify or delete.
- The parent `sites/` Makefile and `dev_container.sh` — shared across all sibling projects.

## Status
- **Biggest hurdle (2027-01-01): getting Google to crawl the site.** Of 43 sitemap URLs, Google has crawled 5 and indexed 3 (`/`, `/usa/`, `/india/bank-holiday/`); 38 have never been fetched. Technical causes are ruled out: the sitemap is read with 0 errors, robots.txt allows Googlebot, pages return 200 with `index,follow`, and each indexed page links to all 42 others. Cause: low site trust (almost no real links). State/country build-outs (v3.N, v3.P) wait until more of the 43 are crawled; v3.K (crawl focus) is next, then v3.M (linkable assets). See `docs/growth.md` 2027-01-01.
- **Stack settled:** Vite 6 + React 18 + TypeScript + Tailwind 3 + shadcn/ui + pnpm + `vite-react-ssg`.
- **Live on production:** `https://isitholiday.today` auto-deploys from `main`. 11 static HTML pages indexable, sitemap.xml: 43 URLs (v2.G, v2.H, v2.K legal, v2.L all-locations, v3.B–v3.E, v3.G UK + Canada); lastmod = content-change date (src/lib/lastmod.ts), not build time.
- **Earlier dead end (do not retry):** Astro + MUI (CJS/ESM interop crash).
- **Current tier:** v2 — Indexability. v2.A–v2.F built; v2.E + v2.G (holiday closure pages) live 2026-11-23 (`958e735`); v2.H (US answer pages, `/` = what holiday is today) built 2026-11-23.
- **Shipped + live:** v2.F date correctness (`f270838`); rebuild Worker on CF since 2026-10-05. Session handoff: `docs/handoff.md`.
- **Next step (per `docs/prd.md` § 5. Phases):** v3.A closed, v3.B–v3.F built 2026-11-25/26 (tomorrow pages; 9 per-holiday pages with NYSE; 2027 calendar + PDF + ICS; religious holiday page; CA/TX/NY state offices, courts, DMV on the state pages; 34 sitemap URLs). v3 US expansion done; TX/NY court + DMV sources still missing. v3.G (UK + Canada, 5 pages; Quebec deferred) built 2026-11-26. v2.I–v2.L done 2026-11-26 (golden content, legal pages, structured data, lastmod fix), v2.M done 2026-11-26 — v2 tier complete. v2.I done (3/34 URLs indexed; manual per-URL Request indexing dropped by operator — do not suggest it). 2028 OPM + Federal Reserve dates added 2027-01-01 (NYSE 2028 was already in); USPS has not published 2028 (rechecked 2027-01-01) — add it during 2027 or holiday pages show "not in this site's data yet" rows. Then v2.I (operator-run index repair ops), v2.J (golden-page content). Holiday closure data (`src/lib/closures.ts`) needs a re-check around Dec 18 for any Dec 24 / Dec 31 executive order.

## Goal — guiding principle
This is NOT a product. It's a high-frequency query engine. Success = coverage (many pages) × accuracy (correct daily answer) × speed (fast load). Prefer simplicity over flexibility, speed over completeness, shipping over perfection.

## Versioning

This project follows the two-level versioning convention canonical
to the portfolio (see `sites/portfolio/AI_AGENTS.md` for the full
statement):

- **`vN`** — major capability tier (SemVer-MAJOR semantics).
- **`vN.X`** — phase letter within a tier (A, B, C, …). Each phase
  is a shippable slice. **`vN.A` is always kickoff / decisions lock**;
  build work starts at `.B`.
- **Two levels only.** When follow-up work emerges inside a tier, push
  later phase letters down to make room.

Track current phase + completed work in `docs/prd.md`.

## Building info

This project's `Makefile` forwards every target to `../Makefile`
(the sites/ workspace) which delegates per-stack work to the central
builder at `~/work/projects/builder/`. Common: `make deps`, `make dev`,
`make build`. Don't duplicate build logic per-site.

## Deployment info

Cloudflare Pages (project `isitholiday-today`). Push to `main` triggers an
auto-build through the Pages Git integration — there is no `wrangler.toml` /
`wrangler.jsonc` in the repo; CF detects pnpm and runs the `build` script,
publishing `dist/`. Unknown URLs get a real 404 from `dist/404.html`. Custom
domain configured in the CF Pages dashboard. Scheduled rebuilds: the
`isitholiday-daily-rebuild` Worker fires the deploy hook at 00:05, 05:05, 08:05 and
18:35 UTC.

## Summary

isitholiday.today answers "is today a holiday?" for a specific place and kind of closure: US federal, state, and Federal Reserve bank holidays, and India's Central Government gazetted, state, and RBI bank holidays. Every page leads with today's yes/no answer, the next holiday, and an upcoming-holidays table, all prerendered as static HTML and refreshed by a scheduled rebuild. Holiday data is hand-entered from official sources, with each source cited.

## Audience

Adults in the US and India checking whether offices, banks, schools, or mail are closed today.

## ICP

US adults about to go to the bank or post office, or waiting on mail, who search on their phone just before going: "is the post office open today", "is there mail today", "are banks closed today", "is today a federal holiday". They want a one-line answer above the fold and a reason they can trust: which calendar it comes from (OPM, Federal Reserve, USPS). Today they get it from generic search snippets, bank or USPS sites, or calendar sites that don't answer the specific closure question. Keyword data came from Ahrefs and was supplied by the operator (see `docs/prd.md`).

## Goals

Display-ad revenue from organic search traffic. Prioritize low-difficulty, high-volume "today" queries over the head term "is today a holiday" (KD 82), and let authority for that head term build over time.

## Tech stack

Vite 6 + React 18 + TypeScript, prerendered to static HTML with `vite-react-ssg`. Tailwind 3, shadcn/ui (Radix), lucide-react, React Router 6, TanStack Query 5. Vitest 3. pnpm 9. Hosted on Cloudflare Pages, plus one cron-only Worker (`workers/daily-rebuild/`) that triggers rebuilds. See **Stack — locked in** above for versions and dead ends.

## Content strategy

1. **Holiday closure pages** (v2.G): one evergreen page per US holiday (`/christmas-eve/` etc.) answering federal / Federal Reserve / Post Office / mail status, data in `src/lib/closures.ts`, rolled to the next year's dates each cycle. Store chains' hours (v3.I, first-party sources only) in `src/lib/stores.ts`; the homepage's "Coming up" section (v3.H) is `src/lib/seasonal.ts` + `src/components/SeasonalClosures.tsx`. Holiday images (v3.J): `images/holidays.csv` → `uv run scripts/gen_images.py --env ~/work/projects/sites/portfolio/portfolio.env` → `public/images/`; only `publish=yes` rows render (sitemap + pages read the same CSV).
2. **US answer-engine pages.** One page per closure intent: what holiday is today, is tomorrow a holiday, next holiday, federal holiday today, post office open today, mail today, banks open today. Each page answers above the fold, then gives the schedule, what's open and closed, exceptions, and sources. Built in `docs/prd.md` v2.H (`src/lib/usAnswers.ts`, `src/lib/answerPages.ts`).
3. **Existing location pages.** These are the 9 US and India country, state, and bank pages, brought up to the golden-page bar (v2.J).
4. **More countries and calendar clusters** (v3).
5. **Linkable assets** (v3.M, after v3.K crawl focus and v3.L rebuild alert): complete, cited calendars per location with ICS + PDF downloads and subscribable feeds, indexed at `/holiday-calendars/`, CC BY 4.0 reuse — built to earn links, the one untested lever (`docs/growth.md` 2027-01-01).

Pages are mostly reference/tool pages with short explanatory prose. The prose must not state any fact that lacks a source.

## Conventions

- pnpm only; Vite ≥ 6; build and test only inside the `sites1` Docker image.
- Holiday data lives in `src/lib/holidays.ts` with an official source cited per block. Never add an unsourced date.
- "Today" is a build-time value: use `useNow()` / `BUILD_TIME` from `src/lib/today.ts`, never `new Date()` in render code.
- Internal links and canonicals use trailing slashes (enforced by `ssg-output.seo.test.ts`).
- New pSEO pages are entries in `src/lib/data.ts`, not new route files.
- **Scale gate** (`docs/prd.md` § 8): every new location or holiday-type page needs ≥3 sourced facts of its own beyond its parent's, must pass the sibling-uniqueness test (Jaccard ≤ 0.5), and ships in batches of ≤10 URLs, each gated on ≥50% of the previous batch being indexed. Pages that fail fold into the parent; no URL.
- Phases use the two-level `vN.X` scheme in `docs/prd.md`. Deferred decisions go in `docs/CLAUDE.md` § Deferred decisions.
