import { describe, it, expect } from "vitest";
import { upcomingClosures } from "./seasonal";

describe("upcomingClosures", () => {
  it("Dec 5, 2026: the four closure-page days then MLK Day, soonest first", () => {
    const days = upcomingClosures("2026-12-05");
    expect(days.map((d) => d.path)).toEqual([
      "/christmas-eve/",
      "/christmas/",
      "/new-years-eve/",
      "/new-years-day/",
      "/mlk-day/",
    ]);
    expect(days.map((d) => d.date)).toEqual(["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01", "2027-01-18"]);
  });

  it("uses the closure pages' sourced labels", () => {
    const [eve, xmas] = upcomingClosures("2026-12-05");
    expect(eve.cells.nyse.status).toBe("early");
    expect(eve.cells.postOffice.text).toMatch(/limited/);
    expect(xmas.cells.banks.status).toBe("closed");
    expect(xmas.cells.mail.status).toBe("closed");
  });

  it("per-holiday days come from the calendars", () => {
    const mlk = upcomingClosures("2026-12-05").find((d) => d.path === "/mlk-day/")!;
    expect(mlk.cells.banks.status).toBe("closed");
    expect(mlk.cells.postOffice.status).toBe("closed");
    expect(mlk.cells.nyse.status).toBe("closed");
  });

  it("past days drop out; today is included", () => {
    expect(upcomingClosures("2026-12-24")[0].path).toBe("/christmas-eve/");
    expect(upcomingClosures("2026-12-25")[0].path).toBe("/christmas/");
    // Closure pages are past; MLK (Jan 18) and Presidents Day (Feb 15) are within 45 days.
    expect(upcomingClosures("2027-01-02").map((d) => d.path)).toEqual(["/mlk-day/", "/presidents-day/"]);
  });

  it("respects the horizon", () => {
    expect(upcomingClosures("2026-11-01", 9)).toEqual([]);
    expect(upcomingClosures("2026-11-01", 10).map((d) => d.path)).toEqual(["/veterans-day/"]);
  });
});
