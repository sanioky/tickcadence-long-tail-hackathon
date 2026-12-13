"use client";
import Link from "next/link";
import { useIsClient, useNow } from "@/lib/client-hooks";
import { dayKey, eventEnd, eventInstant, fmtDay, localParts, utcParts, ymdParts } from "@/lib/format";
import type { CalEvent } from "@/lib/schema";
import { FilterBar, matchesFilters, NoMatches, presentTypesOf, useEventFilters } from "./EventFilters";
import { EventDayList } from "./EventRow";

const WINDOW_DAYS = 30;
const DAY = 86_400_000;

export function CalendarList({ events, buildNow }: { events: CalEvent[]; buildNow: number }) {
  const isClient = useIsClient();
  const now = useNow(buildNow);
  const filters = useEventFilters();

  // The list is small (tens of events), so plain recomputation on each tick is fine.
  const upcoming = events.filter((e) => eventEnd(e) > now && eventInstant(e).getTime() <= now + WINDOW_DAYS * DAY);
  // Chips for the types that occur in the window.
  const presentTypes = presentTypesOf(upcoming);

  const visible = upcoming.filter((e) => matchesFilters(e, filters));

  const byDay = new Map<string, CalEvent[]>();
  for (const e of visible) {
    const key = e.time ? dayKey(isClient ? localParts(eventInstant(e)) : utcParts(eventInstant(e))) : e.date;
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(e);
  }
  const groups = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b));

  const todayKey = dayKey(isClient ? localParts(new Date(now)) : utcParts(new Date(now)));
  const tomorrowKey = dayKey(isClient ? localParts(new Date(now + DAY)) : utcParts(new Date(now + DAY)));

  return (
    <section aria-labelledby="calendar" className="scroll-mt-4" id="calendar-section">
      <div className="flex items-baseline justify-between gap-3">
        <h1 id="calendar" className="text-lg font-semibold">
          Crypto catalyst calendar
        </h1>
        <p className="text-xs text-muted">
          Next {WINDOW_DAYS} days
        </p>
      </div>
      <p className="mt-1 text-sm text-fg-2">
        Token unlocks, US macro releases, listings and upgrades in one calendar, in your time zone.{" "}
        <Link href="/about" className="text-accent hover:underline">
          About the data
        </Link>
      </p>

      <FilterBar presentTypes={presentTypes} filters={filters} count={visible.length} />

      {groups.length === 0 ? (
        <NoMatches />
      ) : (
        <ol className="mt-2">
          {groups.map(([key, list]) => {
            const rel = key === todayKey ? "Today" : key === tomorrowKey ? "Tomorrow" : null;
            return (
              <li key={key} className="mt-4">
                <h2 className="text-sm font-medium text-fg-2">
                  {fmtDay(ymdParts(key), false)}
                  {rel && <span className="ml-2 text-accent">{rel}</span>}
                </h2>
                <EventDayList events={list} />
              </li>
            );
          })}
        </ol>
      )}

      <Link href="/events" className="mt-3 inline-flex min-h-11 items-center text-sm text-accent hover:underline">
        Event archive by month →
      </Link>
    </section>
  );
}
