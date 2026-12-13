"use client";
import { useIsClient, useNow } from "@/lib/client-hooks";
import { eventInstant, localParts, utcParts, ymdParts } from "@/lib/format";
import type { CalEvent } from "@/lib/schema";

const DAY = 86_400_000;

const BASE = "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap";
const iconProps = { viewBox: "0 0 16 16", "aria-hidden": true, className: "size-3.5", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/**
 * Where an event stands, in calendar days: "4 days left" (green), "Today" (blue), "1 day ago" (grey).
 * Days are counted in the browser's time zone (prerender: UTC); all-day events sit on their UTC date everywhere.
 */
export function StatusBadge({ e, buildNow }: { e: Pick<CalEvent, "date" | "time">; buildNow: number }) {
  const isClient = useIsClient();
  const now = useNow(buildNow);
  const parts = isClient ? localParts : utcParts;
  const day = e.time ? parts(eventInstant(e)) : ymdParts(e.date);
  const today = parts(new Date(now));
  const diff = Math.round((Date.UTC(day.y, day.m, day.d) - Date.UTC(today.y, today.m, today.d)) / DAY);

  if (diff === 0)
    return (
      <span className={`${BASE} bg-accent/15 text-accent`}>
        <svg {...iconProps}>
          <circle cx="8" cy="8" r="2.25" fill="currentColor" stroke="none" />
          <circle cx="8" cy="8" r="6.25" />
        </svg>
        Today
      </span>
    );
  const n = Math.abs(diff);
  const text = `${n} ${n === 1 ? "day" : "days"} ${diff > 0 ? "left" : "ago"}`;
  return diff > 0 ? (
    <span className={`${BASE} bg-up/15 text-up`}>
      <svg {...iconProps}>
        <circle cx="8" cy="8" r="6.25" />
        <path d="M8 4.5V8l2.25 1.5" />
      </svg>
      {text}
    </span>
  ) : (
    <span className={`${BASE} bg-surface-2 text-fg-2`}>
      <svg {...iconProps}>
        <circle cx="8" cy="8" r="6.25" />
        <path d="m5.5 8.25 1.75 1.75 3.25-3.5" />
      </svg>
      {text}
    </span>
  );
}
