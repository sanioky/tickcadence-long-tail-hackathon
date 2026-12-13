"use client";
import type { CalEvent } from "@/lib/schema";
import { fmtDay, ymdParts } from "@/lib/format";
import { FilterBar, matchesFilters, NoMatches, presentTypesOf, useEventFilters } from "./EventFilters";
import { EventDayList } from "./EventRow";

/** Events of one month grouped by UTC day, with the same filters as the home calendar. */
export function MonthEvents({ events }: { events: CalEvent[] }) {
  const filters = useEventFilters();
  const visible = events.filter((e) => matchesFilters(e, filters));

  const byDay = new Map<string, CalEvent[]>();
  for (const e of visible) {
    if (!byDay.has(e.date)) byDay.set(e.date, []);
    byDay.get(e.date)!.push(e);
  }

  return (
    <>
      <FilterBar presentTypes={presentTypesOf(events)} filters={filters} count={visible.length} />
      {visible.length === 0 ? (
        <NoMatches />
      ) : (
        <ol className="mt-2">
          {[...byDay].map(([date, list]) => (
            <li key={date} className="mt-4">
              <h2 className="text-sm font-medium text-fg-2">{fmtDay(ymdParts(date), false)}</h2>
              <EventDayList events={list} />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
