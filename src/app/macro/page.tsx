import type { Metadata } from "next";
import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { PageTitle } from "@/components/Headings";
import { JsonLd } from "@/components/JsonLd";
import { LocalTime } from "@/components/LocalTime";
import { BackLink } from "@/components/PageNav";
import { getBuildNow } from "@/lib/data";
import { eventEnd, eventInstant } from "@/lib/format";
import { MACRO, MACRO_KINDS, getMacroEvents, yearRange } from "@/lib/macro";
import { BASE_OPEN_GRAPH, breadcrumbs } from "@/lib/seo";

const title = "US macro calendar for crypto: FOMC, CPI, NFP";
const description =
  "Fed rate decisions (FOMC), US CPI inflation and jobs report (NFP) release dates with countdowns and times in UTC, ET and your time zone.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/macro" },
  openGraph: { ...BASE_OPEN_GRAPH, title, description, url: "/macro" },
};

export default async function MacroIndex() {
  const buildNow = await getBuildNow();
  const series = await Promise.all(
    MACRO_KINDS.map(async (k) => {
      const events = await getMacroEvents(k);
      return { k, info: MACRO[k], events, next: events.find((e) => eventEnd(e) > buildNow) };
    }),
  );

  return (
    <div>
      <JsonLd data={breadcrumbs([["Home", "/"], ["Macro", "/macro"]])} />
      <BackLink href="/">Home</BackLink>
      <PageTitle>{title}</PageTitle>
      <p className="mt-2 text-fg-2">
        The three scheduled US releases that move crypto most: the Fed&apos;s rate decision, CPI inflation and the jobs report.
        Dates from the official Federal Reserve and BLS schedules, times in your time zone.
      </p>

      <ul className="mt-6 grid gap-3 md:grid-cols-3">
        {series.map(({ k, info, events, next }) => (
          <li key={k}>
            <Link
              href={`/macro/${k}`}
              className="flex h-full flex-col rounded-lg border border-line bg-surface p-4 hover:border-line-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <h2 className="text-base font-semibold text-fg">{info.h1}</h2>
              <span className="mt-0.5 text-xs text-muted">
                {events.length} {info.unit}s, {yearRange(events)}
              </span>
              {next ? (
                <>
                  <span className="mt-3 text-xs font-medium uppercase tracking-wider text-muted">Next</span>
                  <span className="mt-0.5 text-sm text-fg">
                    <LocalTime date={next.date} time={next.time} />
                  </span>
                  <span className="mt-1 text-lg font-semibold text-fg">
                    <Countdown target={eventInstant(next).getTime()} end={eventEnd(next)} buildNow={buildNow} />
                  </span>
                </>
              ) : (
                <span className="mt-3 text-sm text-fg-2">No upcoming dates published yet.</span>
              )}
              <span className="mt-auto pt-3 text-sm text-accent">All {info.name} dates →</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
