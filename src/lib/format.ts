// Isomorphic formatting helpers. Hand-rolled (not Intl) for the UTC strings so server HTML and client hydration
// produce identical text regardless of ICU version.
import type { CalEvent, EventType, Impact, NewsCategory } from "./schema";

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const p2 = (n: number) => String(n).padStart(2, "0");

export interface DateParts {
  y: number;
  m: number; // 0-11
  d: number;
  wd: number;
  hh: number;
  mm: number;
}

export function utcParts(t: Date): DateParts {
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), wd: t.getUTCDay(), hh: t.getUTCHours(), mm: t.getUTCMinutes() };
}
export function localParts(t: Date): DateParts {
  return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate(), wd: t.getDay(), hh: t.getHours(), mm: t.getMinutes() };
}

/** "Thu 10 Dec 2026" (year omitted when withYear is false) */
export const fmtDay = (p: DateParts, withYear = true) => `${WD[p.wd]} ${p.d} ${MON[p.m]}${withYear ? ` ${p.y}` : ""}`;
/** "13:30" */
export const fmtTime = (p: DateParts) => `${p2(p.hh)}:${p2(p.mm)}`;
/** "2026-12-10", used as a grouping key */
export const dayKey = (p: DateParts) => `${p.y}-${p2(p.m + 1)}-${p2(p.d)}`;

const MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "YYYY-MM" archive key, e.g. "2026-11". */
export const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
/** "2026-11" -> "November 2026" */
export function fmtMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTH_FULL[m - 1]} ${y}`;
}

/** Parts of a YYYY-MM-DD date string (all-day events: shown on their UTC date in every time zone). */
export function ymdParts(ymd: string): DateParts {
  return utcParts(new Date(`${ymd}T00:00:00Z`));
}

/** UTC instant of an event. Events without time are all-day: 00:00 UTC of their date. */
export function eventInstant(e: Pick<CalEvent, "date" | "time">): Date {
  return new Date(`${e.date}T${e.time ?? "00:00"}:00Z`);
}

/** Moment after which an event counts as past: start time, or end of its UTC day for all-day events. */
export function eventEnd(e: Pick<CalEvent, "date" | "time">): number {
  return eventInstant(e).getTime() + (e.time ? 0 : 86_400_000);
}

/** "4d 03h 12m 05s" */
export function fmtCountdown(ms: number): string {
  if (ms <= 0) return "now";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${d > 0 ? `${d}d ` : ""}${p2(h)}h ${p2(m)}m ${p2(sec)}s`;
}

export const TYPE_LABEL: Record<EventType, string> = {
  macro: "Macro",
  unlock: "Unlock",
  listing: "Listing",
  delisting: "Delisting",
  regulation: "Regulation",
  etf: "ETF",
  upgrade: "Upgrade",
  exchange: "Exchange",
  other: "Other",
};

export const IMPACT_LABEL: Record<Impact, string> = { high: "High", medium: "Medium", low: "Low" };

// Fixed rubric icons (see CLAUDE.md "Tone").
export const NEWS_CATEGORY: Record<NewsCategory, { icon: string; label: string }> = {
  institutional: { icon: "🏦", label: "Institutional" },
  regulation: { icon: "🏛️", label: "Regulation" },
  security: { icon: "⚠️", label: "Security" },
  macro: { icon: "🌍", label: "Macro" },
  onchain: { icon: "🔗", label: "Onchain" },
  inflows: { icon: "📈", label: "Inflows" },
  outflows: { icon: "📉", label: "Outflows" },
  upgrade: { icon: "⚙️", label: "Upgrade" },
  exchange: { icon: "🔄", label: "Exchange" },
  other: { icon: "▪️", label: "Other" },
};

/** plural(1, "event") -> "1 event", plural(3, "event") -> "3 events" */
export const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** 218 -> "$218M", 1250 -> "$1.25B" */
export function fmtUsdM(usdM: number): string {
  if (usdM >= 1000) return `$${(usdM / 1000).toFixed(2).replace(/\.?0+$/, "")}B`;
  if (usdM >= 10) return `$${Math.round(usdM)}M`;
  return `$${usdM.toFixed(1).replace(/\.0$/, "")}M`;
}

/** "x.com/Cointelegraph" from a tweet URL; hostname for anything else. */
export function sourceLabel(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "x.com" || host === "twitter.com") {
      const handle = u.pathname.split("/")[1];
      return handle ? `x.com/${handle}` : host;
    }
    return host;
  } catch {
    return url;
  }
}
