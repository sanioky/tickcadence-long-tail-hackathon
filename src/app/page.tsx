import type { Metadata } from "next";
import Link from "next/link";
import { BriefCard } from "@/components/BriefCard";
import { CalendarList } from "@/components/CalendarList";
import { LongTailBanner } from "@/components/LongTailBanner";
import { NetworkLeaderBanner } from "@/components/NetworkLeaderBanner";
import { NextCatalyst } from "@/components/NextCatalyst";
import { getBriefs, getBuildNow, getEvents } from "@/lib/data";
import { eventEnd, eventInstant } from "@/lib/format";
import { JsonLd } from "@/components/JsonLd";
import { BASE_OPEN_GRAPH, ORGANIZATION, SITE_URL } from "@/lib/seo";
import { longTailLeaders, networkLeaders } from "@/lib/screener";
import { getUnlockNetworks, getUnlockRows } from "@/lib/unlock-rows";

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "TickCadence",
      url: SITE_URL,
      description: "Crypto catalyst calendar (token unlocks, US macro releases, listings, upgrades) and daily crypto market briefs.",
      publisher: { "@id": ORGANIZATION["@id"] },
    },
    ORGANIZATION,
  ],
};

const DAY = 86_400_000;
const LEADER_DAYS = 30;
/** "Long tail": outside the top 100 by market cap; unlocks under $250k are not pressure. */
const LONG_TAIL_RANK = 100;
const LONG_TAIL_MIN_USD = 250_000;
/** The long-tail block sits at the top of the home page until this date (hackathon results 22 Dec 2026), then moves below the cards. Checked at build time. */
const SPOTLIGHT_UNTIL = "2026-12-23";

// Title and description come from the root layout defaults.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { ...BASE_OPEN_GRAPH, type: "website", url: "/" },
};

export default async function Home() {
  const buildNow = await getBuildNow();
  // Ship a wider slice than the 30-day view so the page stays correct for a while after a build;
  // the browser drops past events and applies the 30-day window with its own clock.
  const events = (await getEvents()).filter((e) => eventEnd(e) > buildNow - DAY && eventInstant(e).getTime() <= buildNow + 90 * DAY);
  const briefs = (await getBriefs()).slice(0, 5);
  const [{ rows, today }, networks] = await Promise.all([getUnlockRows(), getUnlockNetworks()]);
  const leaders = networkLeaders(rows, today, LEADER_DAYS);
  const pages = new Set(networks.map((n) => n.id));
  const longTail = longTailLeaders(rows, today, LEADER_DAYS, LONG_TAIL_RANK, LONG_TAIL_MIN_USD);
  const longTailSolana = longTailLeaders(rows, today, LEADER_DAYS, LONG_TAIL_RANK, LONG_TAIL_MIN_USD, 3, "solana");
  const spotlight = today < SPOTLIGHT_UNTIL;
  const longTailBlock = <LongTailBanner items={longTail} solanaItems={longTailSolana} days={LEADER_DAYS} minRank={LONG_TAIL_RANK} spotlight={spotlight} />;

  return (
    <div className="space-y-8">
      <JsonLd data={SITE_JSON_LD} />
      {spotlight && longTailBlock}
      {/* Next catalyst and the unlock leader side by side on wide screens (50/50), stacked below that */}
      <div className={leaders.length > 0 ? "grid gap-4 lg:grid-cols-2" : ""}>
        <NextCatalyst events={events} buildNow={buildNow} />
        <NetworkLeaderBanner leaders={leaders} days={LEADER_DAYS} hasPage={(id) => pages.has(id)} />
      </div>
      {!spotlight && longTailBlock}

      <CalendarList events={events} buildNow={buildNow} />

      <section aria-labelledby="briefs" className="scroll-mt-4">
        <h2 id="briefs" className="text-lg font-semibold">
          Latest briefs
        </h2>
        {briefs.length === 0 ? (
          <p className="mt-2 text-fg-2">No briefs yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {briefs.map((b) => (
              <li key={b.slug}>
                <BriefCard brief={b} />
              </li>
            ))}
          </ul>
        )}
        <Link href="/briefs" className="mt-3 inline-flex min-h-11 items-center text-sm text-accent hover:underline">
          All briefs →
        </Link>
      </section>
    </div>
  );
}
