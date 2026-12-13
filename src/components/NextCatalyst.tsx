"use client";
import Link from "next/link";
import { useNow } from "@/lib/client-hooks";
import { eventInstant, fmtCountdown } from "@/lib/format";
import type { CalEvent } from "@/lib/schema";
import { EventBadges } from "./Badges";
import { CARD_GLOW } from "./card-styles";
import { LocalTime } from "./LocalTime";

/**
 * Countdown to the next verified high-impact event (unconfirmed dates are not used for the headline timer).
 * Home page; also the macro series pages with that series' events and their own heading.
 */
export function NextCatalyst({
  events,
  buildNow,
  heading = "Next catalyst",
  empty = "No high-impact events scheduled in the next 90 days.",
}: {
  events: CalEvent[];
  buildNow: number;
  heading?: string;
  empty?: string;
}) {
  const now = useNow(buildNow);
  const next = events.find((e) => e.verified && e.impact === "high" && eventInstant(e).getTime() > now);

  return (
    <section aria-labelledby="next-catalyst" className={`@container h-full rounded-lg border border-line bg-surface p-4 ${next ? CARD_GLOW : ""}`}>
      <h2 id="next-catalyst" className="text-xs font-medium uppercase tracking-wider text-muted">
        {heading}
      </h2>
      {next ? (
        // Narrow card: one column (title, countdown, date, badges). Card wider than 38rem: details left, countdown right, vertically centred (container query: the card can be half the page on the home).
        <Link
          href={`/events/${next.slug}`}
          className="mt-2 block rounded focus-visible:outline-2 focus-visible:outline-accent @min-[38rem]:grid @min-[38rem]:grid-cols-[1fr_auto] @min-[38rem]:items-center @min-[38rem]:gap-x-6"
        >
          <p className="text-lg font-semibold leading-snug text-fg @min-[38rem]:col-start-1">{next.title}</p>
          <p
            className="mt-1 font-mono text-3xl font-semibold tabular-nums tracking-tight text-fg @min-[28rem]:text-4xl @min-[38rem]:col-start-2 @min-[38rem]:row-span-3 @min-[38rem]:row-start-1 @min-[38rem]:mt-0 @min-[52rem]:text-5xl"
            aria-live="off"
            suppressHydrationWarning
          >
            {fmtCountdown(eventInstant(next).getTime() - now)}
          </p>
          <p className="mt-1 text-sm text-fg-2 @min-[38rem]:col-start-1">
            <LocalTime date={next.date} time={next.time} utc />
          </p>
          <span className="mt-2 block @min-[38rem]:col-start-1">
            <EventBadges e={next} />
          </span>
        </Link>
      ) : (
        <p className="mt-2 text-fg-2">{empty}</p>
      )}
    </section>
  );
}
