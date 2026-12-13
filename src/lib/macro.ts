// US macro releases (/macro pages): which calendar events belong to which series + static reference text.
// Dates come from x_parser data/macro_calendar.json (official schedules, type "macro", verified). Server-only text
// (ET times are formatted with Intl at build time: these pages have no client-side date rendering except <LocalTime>/<Countdown>).
import { getEvents } from "./data";
import { eventInstant, fmtDay, ymdParts } from "./format";
import type { CalEvent } from "./schema";

export const MACRO_KINDS = ["fomc", "cpi", "nfp"] as const;
export type MacroKind = (typeof MACRO_KINDS)[number];

export interface MacroInfo {
  /** Short name used in headings and links: "FOMC". */
  name: string;
  /** "FOMC meeting dates", followed by the year range in the h1. */
  h1: string;
  /** Lower-case noun for counts: "meeting" / "release". */
  unit: string;
  match: RegExp;
  lead: string;
  sections: { heading: string; paragraphs: string[] }[];
  source: { label: string; url: string };
}

const tzNote = (et: string, winterUtc: string, summerUtc: string) =>
  "Release times are fixed in US Eastern Time. In UTC they move by one hour when US daylight saving time starts " +
  `(second Sunday of March) and ends (first Sunday of November): ${et} ET is ${winterUtc} UTC in winter and ${summerUtc} UTC in summer.`;

export const MACRO: Record<MacroKind, MacroInfo> = {
  fomc: {
    name: "FOMC",
    h1: "FOMC meeting dates",
    unit: "meeting",
    match: /\bFOMC\b/,
    lead:
      "Federal Reserve rate decisions: every scheduled FOMC meeting with the statement time in UTC, ET and your time zone, " +
      "a countdown to the next decision, and which meetings come with the dot plot.",
    sections: [
      {
        heading: "What the FOMC is",
        paragraphs: [
          "The Federal Open Market Committee sets the US federal funds target range. It holds eight scheduled meetings a year, " +
            "usually over two days. The policy statement is released at 2:00 PM ET on the last day, followed by the Fed Chair's press conference at 2:30 PM ET.",
          "Four meetings a year (March, June, September, December) also publish the Summary of Economic Projections, " +
            "including the \"dot plot\" of each participant's expected rate path. Minutes of each meeting are released three weeks later.",
        ],
      },
      {
        heading: "Why it matters for crypto",
        paragraphs: [
          "The rate decision and guidance change the price of US dollar liquidity and real yields, which affect all risk assets, including $BTC and $ETH. " +
            "Markets price the expected decision in advance, so the move usually comes from the difference between expectations and the outcome: " +
            "the decision itself, changes in the statement wording, the dot plot and the press conference.",
          "Crypto trades 24/7, so it reacts at 2:00 PM ET on decision day, while volatility often continues through the press conference.",
        ],
      },
      { heading: "Release time", paragraphs: [tzNote("2:00 PM", "19:00", "18:00")] },
    ],
    source: { label: "federalreserve.gov FOMC calendar", url: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" },
  },
  cpi: {
    name: "CPI",
    h1: "US CPI release dates",
    unit: "release",
    match: /\bCPI\b/,
    lead:
      "US Consumer Price Index release schedule: every CPI report date with the release time in UTC, ET and your time zone, " +
      "and a countdown to the next inflation print.",
    sections: [
      {
        heading: "What CPI is",
        paragraphs: [
          "The Consumer Price Index is the main US inflation measure, published monthly by the Bureau of Labor Statistics (BLS) " +
            "at 8:30 AM ET for the previous month. The report shows headline CPI and core CPI (excluding food and energy), " +
            "each as a month-over-month and a year-over-year change.",
        ],
      },
      {
        heading: "Why it matters for crypto",
        paragraphs: [
          "Inflation data changes expectations for the Fed's rate path, and with it US dollar liquidity. " +
            "The market compares the print with the consensus forecast: core CPI month-over-month is usually the number traders watch first.",
          "Crypto trades 24/7, so it reacts at 8:30 AM ET together with US equity and bond futures, before the US stock market opens.",
        ],
      },
      { heading: "Release time", paragraphs: [tzNote("8:30 AM", "13:30", "12:30")] },
    ],
    source: { label: "bls.gov CPI release schedule", url: "https://www.bls.gov/schedule/news_release/cpi.htm" },
  },
  nfp: {
    name: "NFP",
    h1: "US jobs report (NFP) dates",
    unit: "release",
    match: /\bNFP\b|jobs report/i,
    lead:
      "Nonfarm payrolls release schedule: every US Employment Situation report date with the release time in UTC, ET and your time zone, " +
      "and a countdown to the next jobs report.",
    sections: [
      {
        heading: "What the jobs report is",
        paragraphs: [
          "The Employment Situation report is published by the Bureau of Labor Statistics (BLS), usually on the first Friday of the month at 8:30 AM ET. " +
            "Its main numbers are the change in nonfarm payrolls (NFP), the unemployment rate and average hourly earnings. " +
            "Each report also revises payrolls for the two previous months.",
        ],
      },
      {
        heading: "Why it matters for crypto",
        paragraphs: [
          "The labour market is one of the two sides of the Fed's mandate, so the report changes expectations for the rate path. " +
            "The market compares payrolls, unemployment and wage growth with the consensus forecast; large revisions can matter as much as the new number.",
          "Crypto trades 24/7, so it reacts at 8:30 AM ET together with US futures, before the US stock market opens.",
        ],
      },
      { heading: "Release time", paragraphs: [tzNote("8:30 AM", "13:30", "12:30")] },
    ],
    source: { label: "bls.gov Employment Situation schedule", url: "https://www.bls.gov/schedule/news_release/empsit.htm" },
  },
};

export const isMacroKind = (s: string): s is MacroKind => (MACRO_KINDS as readonly string[]).includes(s);

/** Series of a calendar event, if it is one of the tracked official macro releases. */
export function macroKind(e: CalEvent): MacroKind | undefined {
  if (e.type !== "macro" || !e.verified) return undefined;
  return MACRO_KINDS.find((k) => MACRO[k].match.test(e.title));
}

/**
 * Events of one series in chronological order (one per date). On a date with several matches the one with a release time
 * wins: the official schedule has it, a tweet-extracted duplicate often does not.
 */
export async function getMacroEvents(kind: MacroKind): Promise<CalEvent[]> {
  const byDate = new Map<string, CalEvent>();
  for (const e of await getEvents()) {
    if (macroKind(e) !== kind) continue;
    const prev = byDate.get(e.date);
    if (!prev || (!prev.time && e.time)) byDate.set(e.date, e);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** "8:30 AM EST" for an event instant (build-time only). */
export function fmtEt(e: CalEvent): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(
    eventInstant(e),
  );
}

/** "2026–2027" (or one year) for the events' dates. */
export function yearRange(events: CalEvent[]): string {
  const ys = [...new Set(events.map((e) => e.date.slice(0, 4)))];
  return ys.length > 1 ? `${ys[0]}–${ys.at(-1)}` : (ys[0] ?? "");
}

export const hasDotPlot = (e: CalEvent) => /projections|dot plot/i.test(e.title);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];

/** "November 2026" from a title like "US CPI (Nov)" released in Dec 2026 (data month precedes the release). */
function dataPeriod(e: CalEvent): string | undefined {
  const m = MONTHS.indexOf(e.title.match(/\((\w{3})\)/)?.[1] ?? "");
  if (m < 0) return undefined;
  const relY = Number(e.date.slice(0, 4));
  const relM = Number(e.date.slice(5, 7)) - 1;
  return `${MONTH_NAMES[m]} ${m > relM ? relY - 1 : relY}`;
}

/** "28 Jan 2027" (fmtDay without the weekday). */
const shortDay = (date: string) => fmtDay(ymdParts(date)).replace(/^\w+ /, "");

/**
 * Search title of a single release page (/events/<slug>): names the release the way people search for it
 * ("Nonfarm Payrolls", "release date") plus the data month. Falls back to the event title when the month is unknown.
 */
export function releaseTitle(kind: MacroKind, e: CalEvent): string {
  const period = dataPeriod(e);
  switch (kind) {
    case "fomc":
      return `FOMC meeting ${shortDay(e.date)}: ${hasDotPlot(e) ? "rate decision, dot plot" : "rate decision time"}`;
    case "cpi":
      return period ? `US CPI ${period}: release date and time` : e.title;
    case "nfp":
      return period ? `Nonfarm Payrolls (NFP) ${period}: release date` : e.title;
  }
}

/** "The next FOMC meeting is on Wed 28 Jan 2027, 19:00 UTC (2:00 PM EST)." */
export function nextSentence(kind: MacroKind, e: CalEvent): string {
  const m = MACRO[kind];
  return `The next ${m.name} ${m.unit} is on ${fmtDay(ymdParts(e.date))}${e.time ? `, ${e.time} UTC (${fmtEt(e)})` : ""}.`;
}

const NEXT_LABEL: Record<MacroKind, string> = { fomc: "Next FOMC meeting", cpi: "Next US CPI release", nfp: "Next NFP release" };

/** Search title of a series page (/macro/<kind>): the next date first, the schedule range second. */
export const seriesTitle = (kind: MacroKind, next: CalEvent | undefined, years: string): string =>
  next ? `${NEXT_LABEL[kind]}: ${shortDay(next.date)} · Dates ${years}` : `${MACRO[kind].h1} ${years}`;

/**
 * Event-specific paragraph for a single macro release page (/events/<slug>): position in the year,
 * data period, release time and FOMC dot-plot status. Makes each page more than the shared template.
 */
export function releaseSummary(kind: MacroKind, e: CalEvent, series: CalEvent[]): string {
  const year = e.date.slice(0, 4);
  const sameYear = series.filter((x) => x.date.startsWith(year));
  const i = sameYear.findIndex((x) => x.date === e.date);
  // Only for years the calendar fully covers (8 FOMC meetings, 12 BLS releases): partial years would give "first of 1".
  const full = sameYear.length >= (kind === "fomc" ? 8 : 12);
  const pos = i >= 0 && full ? `the ${ORDINALS[i] ?? `#${i + 1}`} of ${sameYear.length} scheduled ${MACRO[kind].name} ${MACRO[kind].unit}s in ${year}` : undefined;
  const at = e.time ? `${fmtEt(e)} (${e.time} UTC)` : "the scheduled time";
  const period = dataPeriod(e);
  switch (kind) {
    case "fomc":
      return (
        `${pos ? `This is ${pos}. ` : ""}The policy statement for this meeting is released at ${at}. ` +
        (hasDotPlot(e)
          ? "This meeting also publishes the Summary of Economic Projections with the dot plot."
          : "No dot plot at this meeting: projections come with the March, June, September and December meetings.")
      );
    case "cpi":
      return `${period ? `This report covers consumer prices for ${period}. ` : ""}${pos ? `It is ${pos}, ` : "It is "}released at ${at}.`;
    case "nfp":
      return `${period ? `This report covers employment for ${period}. ` : ""}${pos ? `It is ${pos}, ` : "It is "}released at ${at}.`;
  }
}
