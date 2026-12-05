import { describe, it, expect } from "vitest";
import { CLOSURE_PAGES } from "./closures";
import { STORE_SOURCES, storeFaq, storesOn } from "./stores";

describe("stores", () => {
  it("every closure-page day has a row for every chain", () => {
    for (const p of CLOSURE_PAGES) expect(storesOn(p.date)).toHaveLength(Object.keys(STORE_SOURCES).length);
  });

  it("no store data outside the closure-page days", () => {
    expect(storesOn("2027-01-18")).toEqual([]);
  });

  it("unannounced days are never filled in", () => {
    const lowes = storesOn("2026-12-24").find((r) => r.id === "lowes")!;
    expect(lowes).toMatchObject({ status: "unknown", text: "Not announced yet" });
  });

  it("sourced 2026 facts", () => {
    const eve = Object.fromEntries(storesOn("2026-12-24").map((r) => [r.id, r]));
    expect(eve.walmart.text).toBe("Closes at 6 p.m.");
    expect(eve.homeDepot.text).toBe("Closes at 5 p.m.");
    const xmas = storesOn("2026-12-25").filter((r) => r.status === "closed").map((r) => r.id);
    expect(xmas).toEqual(["walmart", "target", "costco", "homeDepot", "lowes"]);
  });

  it("every source is a first-party https URL on the company's own domain", () => {
    const domains: Record<string, RegExp> = {
      walmart: /walmart\.com$/, target: /target\.com$/, costco: /costco\.com$/,
      walgreens: /walgreens\.com$/, homeDepot: /homedepot\.com$/, lowes: /lowes\.com$/,
    };
    for (const [id, s] of Object.entries(STORE_SOURCES)) {
      const u = new URL(s.url);
      expect(u.protocol).toBe("https:");
      expect(u.hostname).toMatch(domains[id]);
    }
  });

  it("FAQ only states announced chains", () => {
    const [all, ...rest] = storeFaq("2026-12-25", "Christmas Day", "2026");
    expect(all.question).toBe("Are stores open on Christmas Day 2026?");
    expect(all.answer).toMatch(/^Walmart, Target, Costco, Home Depot, Lowe's are closed/);
    expect(rest.map((f) => f.question)).toEqual(["Is Walmart open on Christmas Day 2026?", "Is Target open on Christmas Day 2026?"]);
    expect(storeFaq("2027-01-18", "MLK Day", "2027")).toEqual([]);
  });
});
