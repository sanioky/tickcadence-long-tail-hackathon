// One dynamic segment serves two page types:
//   /events/YYYY-MM       monthly archive
//   /events/<event-slug>  single event (slugs never look like YYYY-MM: enforced in schema.ts)
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventBadges, Tickers } from "@/components/Badges";
import { CardList } from "@/components/CardList";
import { EventDayList } from "@/components/EventRow";
import { ExternalLink } from "@/components/ExternalLink";
import { DataCredit } from "@/components/DataCredit";
import { type Fact, FactTable } from "@/components/FactTable";
import { PageTitle, SectionHeading } from "@/components/Headings";
import { EventDate } from "@/components/LocalTime";
import { MonthEvents } from "@/components/MonthEvents";
import { StatusBadge } from "@/components/StatusBadge";
import { XLogo } from "@/components/XLogo";
import { BackLink, PrevNext } from "@/components/PageNav";
import { RichText } from "@/components/RichText";
import {
  getBuildNow,
  getCoinMarket,
  getEvent,
  getEventMonths,
  getEvents,
  getPriceSeries,
  getToken,
} from "@/lib/data";
import { PriceChart } from "@/components/PriceChart";
import {
  fmtChange,
  fmtCompact,
  fmtVolume,
  fmtPct,
  fmtPctCapped,
  fmtPrice,
  fmtTokenAmount,
  fmtUsd,
  priceAt,
  unlockFacts,
  unlockSummary,
} from "@/lib/unlock";
import {
  eventInstant,
  fmtDay,
  fmtMonth,
  fmtTime,
  fmtUsdM,
  MONTH_RE,
  sourceLabel,
  TYPE_LABEL,
  utcParts,
  ymdParts,
} from "@/lib/format";
import { getMacroEvents, MACRO, macroKind, releaseSummary, releaseTitle } from "@/lib/macro";
import type { CalEvent } from "@/lib/schema";
import { JsonLd } from "@/components/JsonLd";
import { BASE_OPEN_GRAPH, BASE_TWITTER, breadcrumbs } from "@/lib/seo";

export const dynamicParams = false;

export async function generateStaticParams() {
  const months = (await getEventMonths()).map(([m]) => ({ slug: m }));
  const events = (await getEvents()).map((e) => ({ slug: e.slug }));
  return [...months, ...events];
}

const utcLabel = (e: CalEvent) =>
  `${fmtDay(ymdParts(e.date))}${e.time ? `, ${e.time} UTC` : ""}`;

/** Popup texts for the market data table, by stable id (not by label text, which changes and gets translated). */
const MARKET_HINTS = {
  price: "Price at the last site update, not a live quote.",
  change: "How much the price changed over the last 24 hours and the last 7 days, as of the last site update.",
  marketCap: "Refers to the total market value of a cryptocurrency’s circulating supply.",
  fdv: "Fully Diluted Valuation (FDV) is the theoretical market capitalization of a coin if the entirety of its supply is in circulation, based on its current market price.",
  volume24h: "A measure of a cryptocurrency trading volume across all tracked platforms in the last 24 hours.",
  circulating: "The amount of coins that are circulating in the market and are tradeable by the public.",
};

/** Unlock data for one event: facts at this build's market data, token, template summary. */
async function unlockContext(e: CalEvent) {
  if (e.type !== "unlock") return undefined;
  const coin = await getCoinMarket(e.coingeckoId);
  const token = e.tickers[0] ? await getToken(e.tickers[0]) : undefined;
  const facts = unlockFacts(e, coin, await getBuildNow(), token);
  return { coin, token, facts, summary: unlockSummary(e, facts, token) };
}

/** "3 Dec 2026, 10:40 UTC" */
function fmtAsOf(iso: string): string {
  const d = new Date(iso);
  const p = utcParts(d);
  return `${fmtDay(p)}, ${fmtTime(p)} UTC`;
}

async function getMonth(m: string) {
  const months = await getEventMonths();
  const i = months.findIndex(([k]) => k === m);
  if (i < 0) return undefined;
  return {
    events: months[i][1],
    prev: months[i - 1]?.[0],
    next: months[i + 1]?.[0],
  };
}

function typeSummary(events: CalEvent[]): string {
  const counts = new Map<string, number>();
  for (const e of events)
    counts.set(
      TYPE_LABEL[e.type].toLowerCase(),
      (counts.get(TYPE_LABEL[e.type].toLowerCase()) ?? 0) + 1,
    );
  return [...counts].map(([t, n]) => `${n} ${t}`).join(", ");
}

export async function generateMetadata({
  params,
}: PageProps<"/events/[slug]">): Promise<Metadata> {
  const slug = (await params).slug;

  if (MONTH_RE.test(slug)) {
    const month = await getMonth(slug);
    if (!month) return {};
    const title = `Crypto events in ${fmtMonth(slug)}`;
    const description = `${month.events.length} crypto catalysts in ${fmtMonth(slug)} (${typeSummary(month.events)}): token unlocks, US macro releases, listings and upgrades.`;
    return {
      title,
      description,
      alternates: { canonical: `/events/${slug}` },
      openGraph: {
        ...BASE_OPEN_GRAPH,
        title,
        description,
        url: `/events/${slug}`,
        images: socialCard(slug, title),
      },
      twitter: { ...BASE_TWITTER, images: socialCard(slug, title) },
    };
  }

  const e = await getEvent(slug);
  if (!e) return {};
  const parts = [utcLabel(e), TYPE_LABEL[e.type]];
  if (e.tickers.length) parts.push(e.tickers.map((t) => `$${t}`).join(" "));
  if (!e.verified) parts.push("Unconfirmed");
  const series = macroKind(e);
  const unlock = await unlockContext(e);
  const description = series
    ? `${utcLabel(e)}. ${releaseSummary(series, e, await getMacroEvents(series))} Time in your time zone.`
    : unlock
      ? `${unlock.summary} Time in your time zone.`
      : `${e.title}. ${parts.join(" · ")}. Time in your time zone.`;
  const title = series ? releaseTitle(series, e) : e.title;
  return {
    title,
    description,
    alternates: { canonical: `/events/${e.slug}` },
    openGraph: {
      ...BASE_OPEN_GRAPH,
      title,
      description,
      url: `/events/${e.slug}`,
      images: socialCard(e.slug, e.title),
    },
    twitter: { ...BASE_TWITTER, images: socialCard(e.slug, e.title) },
  };
}

/**
 * Per-page card from ./opengraph-image.tsx. Set explicitly: the page's own openGraph.images would otherwise win.
 * The file has no extension in the static export: public/_headers serves it as image/png on Cloudflare Pages.
 */
const socialCard = (slug: string, alt: string) => [
  {
    url: `/events/${slug}/opengraph-image`,
    width: 1200,
    height: 630,
    alt,
    type: "image/png",
  },
];

export default async function EventsSlugPage({
  params,
}: PageProps<"/events/[slug]">) {
  const slug = (await params).slug;
  return MONTH_RE.test(slug) ? (
    <MonthPage month={slug} />
  ) : (
    <EventPage slug={slug} />
  );
}

async function MonthPage({ month }: { month: string }) {
  const data = await getMonth(month);
  if (!data) notFound();

  return (
    <div>
      <JsonLd
        data={breadcrumbs([
          ["Home", "/"],
          ["Events", "/events"],
          [fmtMonth(month), `/events/${month}`],
        ])}
      />
      <BackLink href="/events">Event archive</BackLink>
      <PageTitle>Crypto events in {fmtMonth(month)}</PageTitle>
      <MonthEvents events={data.events} />

      <PrevNext
        label="Other months"
        prev={
          data.prev
            ? { href: `/events/${data.prev}`, label: fmtMonth(data.prev) }
            : undefined
        }
        next={
          data.next
            ? { href: `/events/${data.next}`, label: fmtMonth(data.next) }
            : undefined
        }
        prevHint="Previous month"
        nextHint="Next month"
      />
    </div>
  );
}

function related(
  all: CalEvent[],
  e: CalEvent,
): { heading: string; list: CalEvent[] } {
  const others = all.filter((x) => x.slug !== e.slug);
  if (e.tickers.length) {
    const byTicker = others.filter((x) =>
      x.tickers.some((t) => e.tickers.includes(t)),
    );
    if (byTicker.length)
      return {
        heading: `Other ${e.tickers.map((t) => `$${t}`).join(", ")} events`,
        list: byTicker.slice(-10),
      };
  }
  const t = eventInstant(e).getTime();
  return {
    heading: `Next ${TYPE_LABEL[e.type].toLowerCase()} events`,
    list: others
      .filter((x) => x.type === e.type && eventInstant(x).getTime() > t)
      .slice(0, 5),
  };
}

async function EventPage({ slug }: { slug: string }) {
  const e = await getEvent(slug);
  if (!e) notFound();
  const buildNow = await getBuildNow();
  const all = await getEvents();
  const rel = related(all, e);
  const relSlugs = new Set(rel.list.map((x) => x.slug));
  const sameDay = all.filter(
    (x) => x.date === e.date && x.slug !== e.slug && !relSlugs.has(x.slug),
  );
  const month = e.date.slice(0, 7);
  const series = macroKind(e);
  // Macro releases: series context + previous/next release in the same series.
  const seriesEvents = series ? await getMacroEvents(series) : [];
  const si = seriesEvents.findIndex((x) => x.date === e.date);
  const sideOf = (x: CalEvent | undefined) =>
    x
      ? { href: `/events/${x.slug}`, label: fmtDay(ymdParts(x.date)) }
      : undefined;

  const rows: Fact[] = [
    ["Date", <EventDate key="dt" date={e.date} time={e.time} />],
  ];
  const unlock = await unlockContext(e);
  const prices = unlock && e.tickers[0] ? await getPriceSeries(e) : undefined;
  const chart = prices && {
    series: prices,
    unlockAt: eventInstant(e).getTime(),
    refPrice: priceAt(prices.points, eventInstant(e).getTime()), // past unlocks only: the series reaches the unlock
  };
  if (!unlock && e.tickers.length)
    rows.push(["Assets", <Tickers key="tk" tickers={e.tickers} />]);
  if (unlock) {
    // Owner data + this build's market data; export usdM/supplyPct are not shown (see src/lib/unlock.ts)
    const { facts } = unlock;
    if (e.tickers.length)
      rows.push([
        "Token",
        <span key="tok" className="font-mono">
          {e.tickers.join(" ")}
        </span>,
      ]);
    if (facts.amount) rows.push(["Amount", facts.amount]);
    if (
      facts.valueUsd !== undefined ||
      facts.circPct !== undefined ||
      facts.volumeDays !== undefined ||
      facts.liquidityPct !== undefined
    )
      rows.push([
        "USD Value\n(current price)",
        <span key="val" className="flex flex-col gap-0.5">
          {facts.valueUsd !== undefined && (
            <span>{fmtUsd(facts.valueUsd)}</span>
          )}
          {facts.circPct !== undefined && (
            <span className="text-fg-2 mt-2">
              {fmtPct(facts.circPct)} of circulating supply
            </span>
          )}
          {facts.volumeDays !== undefined && (
            <span className="text-fg-2">{fmtVolume(facts.volumeDays)}</span>
          )}
          {facts.liquidityPct !== undefined && facts.liquidityUsd !== undefined && (
            <span className="text-fg-2">
              {fmtPctCapped(facts.liquidityPct)} of DEX liquidity (
              {fmtUsd(facts.liquidityUsd)} on {facts.liquidityNetworks})
            </span>
          )}
        </span>,
        { top: true },
      ]);
    if (
      facts.valueBeforeUnlock !== undefined ||
      facts.changeSince !== undefined
    )
      rows.push([
        "USD Value\n(pre-unlock price)",
        <span key="val" className="flex flex-col gap-0.5">
          {facts.valueBeforeUnlock !== undefined && (
            <span>{fmtUsd(facts.valueBeforeUnlock)}</span>
          )}
          {e.priceBeforeUnlock !== undefined && (
            <span className="text-fg-2 mt-2">
              Price before unlock {fmtPrice(e.priceBeforeUnlock)}
              {unlock.coin?.price
                ? ` → ${fmtPrice(unlock.coin.price)} now`
                : ""}
              {facts.changeSince !== undefined
                ? ` (${fmtChange(facts.changeSince)})`
                : ""}
            </span>
          )}
        </span>,
        { top: true },
      ]);
  } else {
    if (e.amount) rows.push(["Amount", e.amount]);
    if (e.usdM !== undefined) rows.push(["Value", fmtUsdM(e.usdM)]);
    if (e.supplyPct !== undefined)
      rows.push(["Share of supply", `${e.supplyPct}%`]);
  }
  if (e.source)
    rows.push([
      "Source",
      <ExternalLink
        key="src"
        href={e.source}
        className="inline-flex items-center text-accent underline"
      >
        {sourceLabel(e.source)}
      </ExternalLink>,
    ]);
  // Project links as pills, last row (more kinds later: website, docs, …)
  if (unlock?.token?.x)
    rows.push([
      "Community",
      <span key="com" className="flex flex-wrap gap-2">
        <ExternalLink
          href={`https://x.com/${unlock.token.x}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-surface-2 px-2.5 text-sm font-medium text-fg hover:bg-line"
        >
          <XLogo className="size-3.5" />
          Twitter
        </ExternalLink>
      </span>,
    ]);

  return (
    <article>
      {/* Breadcrumbs only: Google's Event rich results are for attendable events (venue/online), not token unlocks. */}
      <JsonLd
        data={breadcrumbs([
          ["Home", "/"],
          ...(series
            ? ([
                ["Macro", "/macro"],
                [MACRO[series].h1, `/macro/${series}`],
              ] as [string, string][])
            : ([
                ["Events", "/events"],
                [fmtMonth(month), `/events/${month}`],
              ] as [string, string][])),
          [e.title, `/events/${e.slug}`],
        ])}
      />
      {/* "Up" in the hierarchy (static page: no referrer). Macro releases belong to their series page. */}
      {series ? (
        <BackLink href={`/macro/${series}`}>{MACRO[series].h1}</BackLink>
      ) : (
        <BackLink href="/">Home</BackLink>
      )}
      <PageTitle>{e.title}</PageTitle>
      <div className="mt-3">
        <EventBadges e={e}>
          <StatusBadge e={e} buildNow={buildNow} />
        </EventBadges>
      </div>

      {unlock && (
        <p className="mt-5 leading-relaxed text-fg-2">{unlock.summary}</p>
      )}
      {e.description && (
        <p className="mt-3 leading-relaxed text-fg-2">
          <RichText text={e.description} />
        </p>
      )}

      {!e.verified && (
        <p className="mt-4 rounded-lg border border-dashed border-warn/60 p-3 text-sm text-fg-2">
          <span className="font-medium text-warn">Unconfirmed.</span> This event
          was extracted automatically from posts on X and has not been reviewed
          yet. The date or details may be wrong; check the source.
        </p>
      )}

      <FactTable className="mt-5" rows={rows} />
      {unlock && <DataCredit variant="both" className="mt-3" />}

      {e.breakdown && e.breakdown.length > 0 && (
        <section className="mt-8">
          <SectionHeading>Who receives this unlock</SectionHeading>
          <FactTable
            className="mt-2"
            mono
            labels="content"
            rows={e.breakdown.map((b) => [
              b.allocation,
              <>
                {fmtTokenAmount(b.tokens, e.tokensExact === true)}
                {e.tokens ? (
                  <span className="text-muted">
                    {" "}
                    · {fmtPct((b.tokens / e.tokens) * 100)}
                  </span>
                ) : null}
              </>,
            ])}
          />
        </section>
      )}

      {chart && (
        <section className="mt-8">
          <SectionHeading>
            ${e.tickers[0]} price around the unlock (±30 days)
          </SectionHeading>
          <PriceChart
            points={chart.series.points}
            unlockAt={chart.unlockAt}
            refPrice={chart.refPrice}
            ticker={e.tickers[0]}
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
            <span>USD price, 4-hour steps, times in UTC.</span>
            <DataCredit variant="price" />
          </div>
        </section>
      )}

      {unlock?.coin && (
        <section className="mt-8">
          <SectionHeading>${e.tickers[0]} market data</SectionHeading>
          <FactTable
            className="mt-2"
            mono
            rows={(
              [
                [
                  "Price",
                  unlock.coin.price !== null
                    ? fmtPrice(unlock.coin.price)
                    : null,
                  { hint: MARKET_HINTS.price },
                ],
                [
                  "Change",
                  unlock.coin.change24h === null &&
                  unlock.coin.change7d === null ? null : (
                    <>
                      {(
                        [
                          [unlock.coin.change24h, "24h"],
                          [unlock.coin.change7d, "7d"],
                        ] as [number | null, string][]
                      )
                        .filter(([v]) => v !== null)
                        .map(([v, label], i) => (
                          <span key={label}>
                            {i > 0 && " · "}
                            <span className={v! >= 0 ? "text-up" : "text-down"}>
                              {fmtChange(v!)}
                            </span>{" "}
                            {label}
                          </span>
                        ))}
                    </>
                  ),
                  { hint: MARKET_HINTS.change },
                ],
                [
                  "Market Cap",
                  unlock.coin.marketCap !== null
                    ? fmtUsd(unlock.coin.marketCap)
                    : null,
                  { hint: MARKET_HINTS.marketCap },
                ],
                [
                  "FDV",
                  unlock.coin.fdv !== null ? fmtUsd(unlock.coin.fdv) : null,
                  { hint: MARKET_HINTS.fdv },
                ],
                [
                  "24h Volume",
                  unlock.coin.volume24h !== null
                    ? fmtUsd(unlock.coin.volume24h)
                    : null,
                  { hint: MARKET_HINTS.volume24h },
                ],
                [
                  "Circulating",
                  unlock.coin.circulatingSupply !== null
                    ? `${fmtCompact(unlock.coin.circulatingSupply)} ${e.tickers[0]}`
                    : null,
                  { hint: MARKET_HINTS.circulating },
                ],
              ] as Fact[]
            ).filter(([, v]) => v !== null)}
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
            <span>Updated {fmtAsOf(unlock.coin.fetchedAt)}.</span>
            <DataCredit />
          </div>
        </section>
      )}

      {series && (
        <section className="mt-8">
          <SectionHeading>About this release</SectionHeading>
          <p className="mt-2 leading-relaxed text-fg-2">
            {releaseSummary(series, e, seriesEvents)}
          </p>
          {/* First paragraph of the series' "What it is" and "Why it matters" sections; the full text lives on /macro/<kind>. */}
          {MACRO[series].sections.slice(0, 2).map((s) => (
            <p key={s.heading} className="mt-2 leading-relaxed text-fg-2">
              {s.paragraphs[0]}
            </p>
          ))}
          <PrevNext
            label={`Other ${MACRO[series].name} dates`}
            prev={sideOf(seriesEvents[si - 1])}
            next={sideOf(seriesEvents[si + 1])}
            prevHint={`Previous ${MACRO[series].name}`}
            nextHint={`Next ${MACRO[series].name}`}
          />
        </section>
      )}

      {rel.list.length > 0 && (
        <section className="mt-8">
          <SectionHeading>{rel.heading}</SectionHeading>
          <CardList className="mt-2">
            {rel.list.map((x) => (
              <li key={x.slug}>
                <Link
                  href={`/events/${x.slug}`}
                  className="flex min-h-11 flex-col justify-center gap-0.5 px-3 py-2.5 hover:bg-surface-2"
                >
                  <span className="text-sm text-fg">{x.title}</span>
                  <span className="text-xs text-muted">
                    {utcLabel(x)}
                    {!x.verified && (
                      <span className="text-warn"> · Unconfirmed</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </CardList>
        </section>
      )}

      {sameDay.length > 0 && (
        <section className="mt-8">
          <SectionHeading>
            Also on {fmtDay(ymdParts(e.date), false)}
          </SectionHeading>
          <EventDayList events={sameDay} />
        </section>
      )}

      <div className="mt-6 flex flex-wrap gap-x-5">
        {series && (
          <Link
            href={`/macro/${series}`}
            className="inline-flex min-h-11 items-center text-sm text-accent hover:underline"
          >
            {MACRO[series].h1} →
          </Link>
        )}
        <Link
          href={`/events/${month}`}
          className="inline-flex min-h-11 items-center text-sm text-accent hover:underline"
        >
          All events in {fmtMonth(month)} →
        </Link>
      </div>
    </article>
  );
}
