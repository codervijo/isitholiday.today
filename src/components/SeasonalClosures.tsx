import { Link } from "react-router-dom";
import { SEASONAL_COLUMNS, upcomingClosures, type SeasonalStatus } from "@/lib/seasonal";
import { formatLong } from "@/lib/holidayPages";
import { todayIn, useNow } from "@/lib/today";
import { US_TZ } from "@/lib/usAnswers";
import { storesOn } from "@/lib/stores";

const STYLE: Record<SeasonalStatus, string> = {
  closed: "text-red-700 dark:text-red-400 font-semibold",
  open: "text-green-700 dark:text-green-400 font-semibold",
  early: "text-amber-700 dark:text-amber-400 font-semibold",
  none: "text-muted-foreground",
};

/** v3.H: the next few weeks' US holiday closures, with links to each holiday's page. */
export default function SeasonalClosures() {
  const today = todayIn(US_TZ, useNow());
  const days = upcomingClosures(today);
  if (!days.length) return null;

  return (
    <section className="mt-12 border-t pt-10" aria-labelledby="coming-up">
      <h2 id="coming-up" className="text-2xl font-bold tracking-tight mb-1">
        Coming up: are banks, Post Offices and the stock market open?
      </h2>
      <p className="text-muted-foreground max-w-2xl mb-6">
        US holiday closures for the next few weeks, from the Federal Reserve, USPS and NYSE schedules. Individual
        bank branches and Post Offices set their own hours.
      </p>
      <div className="space-y-6">
        {days.map((d) => (
          <div key={d.path} className="rounded-lg border p-5">
            <h3 className="font-semibold text-lg">
              <Link to={d.path} className="underline underline-offset-4 hover:text-primary">
                {d.name}
              </Link>
              <span className="font-normal text-muted-foreground">, {formatLong(d.date)}</span>
            </h3>
            <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
              {SEASONAL_COLUMNS.map((c) => (
                <div key={c.id} className="flex flex-wrap gap-x-2">
                  <dt className="text-muted-foreground">{c.label}:</dt>
                  <dd className={STYLE[d.cells[c.id].status]}>{d.cells[c.id].text}</dd>
                </div>
              ))}
            </dl>
            {(() => {
              const stores = storesOn(d.date).filter((r) => r.status !== "unknown");
              return stores.length ? (
                <p className="mt-3 text-sm">
                  <span className="text-muted-foreground">Stores: </span>
                  {stores.map((r) => `${r.name} ${r.text.charAt(0).toLowerCase()}${r.text.slice(1)}`).join("; ").replace(/\.$/, "")}.
                </p>
              ) : null;
            })()}
            <p className="mt-3 text-sm">
              <Link to={d.path} className="text-primary underline-offset-4 hover:underline">
                {d.name}: banks, Post Office, mail and store hours →
              </Link>
            </p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm">
        <Link to="/2027-federal-holiday-calendar/" className="text-primary underline-offset-4 hover:underline">
          2027 federal holiday calendar (PDF and calendar download) →
        </Link>
      </p>
    </section>
  );
}
