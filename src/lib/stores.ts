/**
 * v3.I — US store chains' hours on the closure-page days.
 *
 * First-party sources only: the company's own newsroom, FAQ or holiday-hours
 * page. News coverage is never a source. A day the company hasn't announced is
 * "Not announced yet", never inferred from a prior year. Single-store pages are
 * not used for chainwide answers. Chains with no first-party fact at all are
 * left out rather than listed as unknown.
 *
 * Each cycle: re-read every source, update rows + STORES_CHECKED; chains
 * usually announce Christmas hours in November–December.
 */

/** Date every row below was last read against its source. */
export const STORES_CHECKED = "2026-12-05";

export interface StoreSource {
  label: string;
  url: string;
}

export const STORE_SOURCES = {
  walmart: {
    label: "Walmart: holiday 2026 store hours",
    url: "https://corporate.walmart.com/askwalmart/what-are-walmarts-holiday-2026-store-hours",
  },
  target: {
    label: "Target: 2026 holiday shopping information",
    url: "https://corporate.target.com/press/fact-sheet/2026/11/holiday-shopping-information",
  },
  costco: {
    label: "Costco: holiday closures (U.S. warehouses)",
    url: "https://customerservice.costco.com/app/answers/detail/a_id/701",
  },
  walgreens: {
    label: "Walgreens: Holiday Hub",
    url: "https://corporate.walgreens.com/holiday-hub/",
  },
  homeDepot: {
    label: "The Home Depot: store holiday hours",
    url: "https://corporate.homedepot.com/news/company/store-holiday-hours-home-depot",
  },
  lowes: {
    label: "Lowe's: holiday 2026 news release",
    url: "https://corporate.lowes.com/newsroom/press-releases/lowes-unveils-holiday-2026-lineup-new-",
  },
} satisfies Record<string, StoreSource>;

export type StoreId = keyof typeof STORE_SOURCES;
export type StoreStatus = "open" | "closed" | "early" | "varies" | "unknown";

export interface StoreHours {
  status: StoreStatus;
  /** Short answer, close to the source's own words. */
  text: string;
}

export const STORE_NAMES: Record<StoreId, string> = {
  walmart: "Walmart",
  target: "Target",
  costco: "Costco",
  walgreens: "Walgreens",
  homeDepot: "Home Depot",
  lowes: "Lowe's",
};

const NOT_ANNOUNCED: StoreHours = { status: "unknown", text: "Not announced yet" };

/** Sourced rows by date (YYYY-MM-DD). A missing chain/date is "Not announced yet". */
const HOURS: Record<string, Partial<Record<StoreId, StoreHours>>> = {
  "2026-12-24": {
    walmart: { status: "early", text: "Closes at 6 p.m." },
    target: { status: "early", text: "Closes by 8 p.m. local time" },
    walgreens: { status: "open", text: "Open regular hours (pharmacy hours vary)" },
    homeDepot: { status: "early", text: "Closes at 5 p.m." },
  },
  "2026-12-25": {
    walmart: { status: "closed", text: "Closed" },
    target: { status: "closed", text: "Closed" },
    costco: { status: "closed", text: "Closed (U.S. warehouses close every Christmas Day)" },
    walgreens: { status: "open", text: "Open regular hours (pharmacy hours vary)" },
    homeDepot: { status: "closed", text: "Closed" },
    lowes: { status: "closed", text: "Closed" },
  },
  "2026-12-31": {
    walmart: { status: "open", text: "Open regular hours" },
    target: { status: "open", text: "Open (no hours announced)" },
    walgreens: { status: "open", text: "Open regular hours (pharmacy hours vary)" },
    homeDepot: { status: "early", text: "Closes at 6 p.m." },
  },
  "2027-01-01": {
    walmart: { status: "open", text: "Open regular hours" },
    target: { status: "varies", text: "Hours vary by location" },
    costco: { status: "closed", text: "Closed (U.S. warehouses close every New Year's Day)" },
    walgreens: { status: "open", text: "Open regular hours (pharmacy hours vary)" },
    homeDepot: { status: "open", text: "Open 9 a.m. to 8 p.m." },
  },
};

const ORDER = Object.keys(STORE_SOURCES) as StoreId[];

export interface StoreRow extends StoreHours {
  id: StoreId;
  name: string;
  source: StoreSource;
}

/** Every chain's row for `date`, or [] if the site has no store data for that date. */
export function storesOn(date: string): StoreRow[] {
  const day = HOURS[date];
  if (!day) return [];
  return ORDER.map((id) => ({ id, name: STORE_NAMES[id], source: STORE_SOURCES[id], ...(day[id] ?? NOT_ANNOUNCED) }));
}

/** FAQ entries for the chains with an announced status on `date` (holiday = "Christmas Eve"). */
export function storeFaq(date: string, holiday: string, year: string): { question: string; answer: string }[] {
  const rows = storesOn(date).filter((r) => r.status !== "unknown");
  if (!rows.length) return [];
  const sentence = (r: StoreRow) => `${r.name}: ${r.text.charAt(0).toLowerCase()}${r.text.slice(1)}`;
  const closed = rows.filter((r) => r.status === "closed").map((r) => r.name);
  const lead = closed.length
    ? `${closed.join(", ")} ${closed.length === 1 ? "is" : "are"} closed on ${holiday} ${year}.`
    : `None of these chains has announced a full closure on ${holiday} ${year}.`;
  return [
    {
      question: `Are stores open on ${holiday} ${year}?`,
      answer: `${lead} From each company's own announcement: ${rows.map(sentence).join("; ").replace(/\.$/, "")}. Hours can differ at individual stores.`,
    },
    ...rows
      .filter((r) => r.id === "walmart" || r.id === "target")
      .map((r) => ({
        question: `Is ${r.name} open on ${holiday} ${year}?`,
        answer: `${r.status === "closed" ? "No" : r.status === "early" ? "Yes, with early closing" : r.status === "open" ? "Yes" : "It depends on the store"}. ${r.name} says: ${r.text.charAt(0).toLowerCase()}${r.text.slice(1).replace(/\.$/, "")}. Hours can vary by location, so check your store.`,
      })),
  ];
}
