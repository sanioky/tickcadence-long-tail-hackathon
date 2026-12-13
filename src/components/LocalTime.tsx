"use client";
import { useIsClient } from "@/lib/client-hooks";
import { eventInstant, fmtDay, fmtTime, localParts, utcParts, ymdParts } from "@/lib/format";

function tzName(t: Date, style: "short" | "shortOffset" = "short"): string {
  try {
    return new Intl.DateTimeFormat(undefined, { timeZoneName: style }).formatToParts(t).find((p) => p.type === "timeZoneName")?.value ?? "";
  } catch {
    return "";
  }
}

/**
 * Event date row: "Tue 15 Dec 2026" (all day) or "Tue 15 Dec 2026 10:00 (UTC) · 12:00 (GMT+2)".
 * The local part is added after hydration, only when the browser zone is not UTC; it repeats the day when that differs.
 */
export function EventDate({ date, time }: { date: string; time?: string }) {
  const isClient = useIsClient();
  if (!time) return <time dateTime={date}>{fmtDay(ymdParts(date))}</time>;
  const t = eventInstant({ date, time });
  const u = utcParts(t);
  let local = "";
  if (isClient && t.getTimezoneOffset() !== 0) {
    const l = localParts(t);
    const day = l.y !== u.y || l.m !== u.m || l.d !== u.d ? `${fmtDay(l)} ` : "";
    local = ` · ${day}${fmtTime(l)} (${tzName(t, "shortOffset")})`;
  }
  return (
    <time dateTime={t.toISOString()} suppressHydrationWarning>
      {fmtDay(u)} {fmtTime(u)} (UTC){local}
    </time>
  );
}

/**
 * Event or brief time. Prerendered in UTC, switched to the browser time zone after hydration.
 * All-day events (no time) are shown on their UTC date everywhere.
 * show: "full" = day + time, "time" = time only (day is shown elsewhere), "day" = day only.
 * utc: also show " · 19:00 UTC" when the browser zone is not UTC (headline cards: crypto audiences think in UTC).
 */
export function LocalTime({
  date,
  time,
  iso,
  show = "full",
  withYear = true,
  utc = false,
}: {
  date?: string;
  time?: string;
  iso?: string;
  show?: "full" | "time" | "day";
  withYear?: boolean;
  utc?: boolean;
}) {
  const isClient = useIsClient();
  const t = iso ? new Date(iso) : eventInstant({ date: date!, time });
  const allDay = !iso && !time;

  if (allDay) {
    const p = ymdParts(date!);
    return <time dateTime={date}>{show === "time" ? "All day" : `${fmtDay(p, withYear)}${show === "full" ? ", all day" : ""}`}</time>;
  }

  const p = isClient ? localParts(t) : utcParts(t);
  const zone = isClient ? tzName(t) : "UTC";
  const text = show === "time" ? fmtTime(p) : show === "day" ? fmtDay(p, withYear) : `${fmtDay(p, withYear)}, ${fmtTime(p)}`;
  return (
    <time dateTime={t.toISOString()} suppressHydrationWarning>
      {text}
      {show !== "day" && zone ? ` ${zone}` : null}
      {utc && isClient && show === "full" && t.getTimezoneOffset() !== 0 ? ` · ${fmtTime(utcParts(t))} UTC` : null}
    </time>
  );
}
