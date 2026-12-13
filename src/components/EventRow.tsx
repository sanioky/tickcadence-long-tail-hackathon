import Link from "next/link";
import type { CalEvent } from "@/lib/schema";
import { EventBadges, Tickers } from "./Badges";
import { CardList } from "./CardList";
import { LocalTime } from "./LocalTime";
import { fmtPct } from "@/lib/unlock";

/** Upcoming unlock size as % of circulating supply (build-time market data), after the title; the rest is on the event page. */
function CircPct({ e }: { e: CalEvent }) {
  if (e.circPct === undefined) return null;
  return (
    <span className="ml-1.5 whitespace-nowrap font-mono text-xs tabular-nums text-fg-2" title="Share of circulating supply (CoinGecko, as of the last site update)">
      ({fmtPct(e.circPct)} circ.)
    </span>
  );
}

/** One event in a day list: time column, title, badges. Used by the home calendar and the monthly archive. */
export function EventRow({ e }: { e: CalEvent }) {
  return (
    <Link
      href={`/events/${e.slug}`}
      className="grid min-h-11 grid-cols-[5.5rem_1fr] gap-x-3 px-3 py-3 hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent md:grid-cols-[6rem_1fr_auto] md:items-center"
    >
      <span className="pt-0.5 font-mono text-sm tabular-nums text-fg-2 md:pt-0">
        <LocalTime date={e.date} time={e.time} show="time" />
      </span>
      <span className="min-w-0">
        <span className={`block leading-snug ${e.verified ? "text-fg" : "text-fg-2"}`}>
          {e.title}
          <CircPct e={e} />
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 md:hidden">
          <EventBadges e={e} />
          <Tickers tickers={e.tickers} />
        </span>
      </span>
      <span className="hidden items-center gap-2 md:flex">
        <Tickers tickers={e.tickers} />
        <EventBadges e={e} />
      </span>
    </Link>
  );
}

/** Rounded card holding a day's events. */
export function EventDayList({ events }: { events: CalEvent[] }) {
  return (
    <CardList className="mt-1">
      {events.map((e) => (
        <li key={e.slug}>
          <EventRow e={e} />
        </li>
      ))}
    </CardList>
  );
}
