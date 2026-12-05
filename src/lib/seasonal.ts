/**
 * v3.H — upcoming holiday closures for the homepage.
 *
 * Google re-crawls `/` every couple of days while most deeper pages wait in
 * the crawl queue, so the homepage carries direct answers for the next few
 * weeks' holidays and links to each holiday's page. Every status comes from
 * the already-sourced data: closure-page rows (src/lib/closures.ts) for the
 * days that have a closure page, otherwise the calendars behind the
 * per-holiday pages (src/lib/holidayPages.ts). Nothing is added here.
 */
import { CLOSURE_PAGES, type ClosureRow, type ClosureStatus } from "./closures";
import { HOLIDAY_DEFS, buildHolidayView, cell, type Institution } from "./holidayPages";
import { daysBetween } from "./usAnswers";

export type SeasonalInstitution = "banks" | "postOffice" | "mail" | "nyse";
export type SeasonalStatus = ClosureStatus | "none";

export interface SeasonalCell {
  status: SeasonalStatus;
  text: string;
}

export interface SeasonalDay {
  date: string;
  name: string;
  path: string;
  cells: Record<SeasonalInstitution, SeasonalCell>;
}

export const SEASONAL_COLUMNS: { id: SeasonalInstitution; label: string }[] = [
  { id: "banks", label: "Banks (Federal Reserve)" },
  { id: "postOffice", label: "Post Offices" },
  { id: "mail", label: "Mail delivery" },
  { id: "nyse", label: "Stock market (NYSE)" },
];

const ROW_FOR: Record<SeasonalInstitution, ClosureRow["who"]> = {
  banks: "Federal Reserve",
  postOffice: "Post Offices",
  mail: "Mail delivery",
  nyse: "Stock market (NYSE)",
};

const INST_FOR: Record<SeasonalInstitution, Institution> = {
  banks: "fed",
  postOffice: "postOffice",
  mail: "mail",
  nyse: "nyse",
};

const ids = SEASONAL_COLUMNS.map((c) => c.id);

/**
 * Holidays dated from `today` through `today + horizonDays`, soonest first.
 * Closure-page days use that page's sourced labels; per-holiday pages use the
 * observed weekday most institutions close.
 */
export function upcomingClosures(today: string, horizonDays = 45): SeasonalDay[] {
  const inWindow = (d: string) => d >= today && daysBetween(today, d) <= horizonDays;
  const days: SeasonalDay[] = [];

  for (const p of CLOSURE_PAGES) {
    if (!inWindow(p.date)) continue;
    const cells = Object.fromEntries(
      ids.map((id) => {
        const row = p.rows.find((r) => r.who === ROW_FOR[id]);
        return [id, row ? { status: row.status, text: row.label } : { status: "none", text: "—" }];
      }),
    ) as Record<SeasonalInstitution, SeasonalCell>;
    days.push({ date: p.date, name: p.holiday, path: `/${p.slug}/`, cells });
  }

  for (const def of HOLIDAY_DEFS) {
    const v = buildHolidayView(def, today);
    if (!v || !inWindow(v.main)) continue;
    const cells = Object.fromEntries(ids.map((id) => [id, cell(INST_FOR[id], v.main)])) as Record<
      SeasonalInstitution,
      SeasonalCell
    >;
    days.push({ date: v.main, name: def.name, path: `/${def.slug}/`, cells });
  }

  return days.sort((a, b) => a.date.localeCompare(b.date));
}
