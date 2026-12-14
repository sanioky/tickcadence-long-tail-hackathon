// /about: who and what the site is, where the data comes from, how the numbers are calculated, how often it updates.
// Written for readers and for search / AI systems that need to judge the source: facts only, no marketing.
import type { Metadata } from "next";
import Link from "next/link";
import { DataCredit } from "@/components/DataCredit";
import { ExternalLink } from "@/components/ExternalLink";
import { PageTitle, SectionHeading } from "@/components/Headings";
import { JsonLd } from "@/components/JsonLd";
import { BackLink } from "@/components/PageNav";
import { X_URL } from "@/components/XLogo";
import { BASE_OPEN_GRAPH, ORGANIZATION, SITE_URL, breadcrumbs } from "@/lib/seo";

const title = "About TickCadence";
const description =
  "TickCadence is a free crypto catalyst calendar: token unlocks, US macro releases, listings and upgrades, plus daily market briefs. Where the data comes from and how the numbers are calculated.";

export const metadata: Metadata = {
  title: "About the site and its data", // the layout template adds "· TickCadence"
  description,
  alternates: { canonical: "/about" },
  openGraph: { ...BASE_OPEN_GRAPH, title, description, url: "/about" },
};

const ABOUT_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": `${SITE_URL}/about`,
  url: `${SITE_URL}/about`,
  name: title,
  description,
  about: { "@id": ORGANIZATION["@id"] },
};

const P = "mt-2 leading-relaxed text-fg-2";
const LINK = "text-accent hover:underline";

export default function AboutPage() {
  return (
    <article>
      <JsonLd data={[ABOUT_JSON_LD, breadcrumbs([["Home", "/"], ["About", "/about"]])]} />
      <BackLink href="/">Home</BackLink>
      <PageTitle>{title}</PageTitle>
      <p className={P}>
        TickCadence is a free calendar of the events that move crypto markets: token unlocks, US macro releases (FOMC, CPI, jobs report), exchange listings
        and delistings, network upgrades and regulation. Every date is shown in your time zone. Twice a day it also publishes a short market brief. The
        site is information only: no ads, no affiliate links, no trading advice.
      </p>

      <section className="mt-8" aria-labelledby="what">
        <SectionHeading id="what">What you can find here</SectionHeading>
        <ul className="mt-2 space-y-2 leading-relaxed text-fg-2">
          <li>
            <Link href="/events" className={LINK}>Events</Link>: the calendar for the next 30 days with filters by type and impact, and an archive by month.
          </li>
          <li>
            <Link href="/unlocks" className={LINK}>Unlocks</Link>: upcoming token unlocks ranked by value, share of the circulating supply, trading volume and DEX
            liquidity, with a daily chart. Per-network views, for example <Link href="/unlocks/solana" className={LINK}>Solana</Link>.
          </li>
          <li>
            <Link href="/macro" className={LINK}>Macro</Link>: the full schedule of FOMC decisions, CPI and jobs reports with times in UTC and ET.
          </li>
          <li>
            <Link href="/briefs" className={LINK}>Briefs</Link>: morning and evening summaries of prices, top movers and the catalysts of the day.
          </li>
        </ul>
      </section>

      <section className="mt-8" aria-labelledby="sources">
        <SectionHeading id="sources">Where the data comes from</SectionHeading>
        <ul className="mt-2 space-y-2 leading-relaxed text-fg-2">
          <li>
            <strong className="font-medium text-fg">Prices and market data</strong> (price, market cap, FDV, circulating supply, 24h volume) come from the
            CoinGecko API. DEX liquidity comes from CoinGecko&apos;s on-chain
            (GeckoTerminal) data.
            <DataCredit variant="both" className="mt-2" />
          </li>
          <li>
            <strong className="font-medium text-fg">Unlock schedules</strong> are compiled by hand from primary sources: project documentation, official
            announcements and vesting contracts. They are not copied from other unlock trackers.
          </li>
          <li>
            <strong className="font-medium text-fg">Macro dates</strong> follow the official schedules of the{" "}
            <ExternalLink follow href="https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" className={LINK}>Federal Reserve</ExternalLink> and the{" "}
            <ExternalLink follow href="https://www.bls.gov/schedule/" className={LINK}>Bureau of Labor Statistics</ExternalLink>.
          </li>
          <li>
            <strong className="font-medium text-fg">Other events</strong> (listings, upgrades, regulation) are collected from public posts of crypto news
            accounts on X.
          </li>
          <li>
            <strong className="font-medium text-fg">Briefs</strong> are written by an AI model from the same public sources and market data. They state facts and numbers, not
            predictions.
          </li>
        </ul>
      </section>

      <section className="mt-8" aria-labelledby="numbers">
        <SectionHeading id="numbers">How the unlock numbers are calculated</SectionHeading>
        <ul className="mt-2 space-y-2 leading-relaxed text-fg-2">
          <li>
            <strong className="font-medium text-fg">Value</strong> = unlocked tokens × the current price. It changes with the price, so it is recalculated
            at every site update.
          </li>
          <li>
            <strong className="font-medium text-fg">% of circulating supply</strong> = unlocked tokens ÷ circulating supply.
          </li>
          <li>
            <strong className="font-medium text-fg">vs 24h volume</strong> = value ÷ the token&apos;s 24h trading volume: how many days of trading the unlock
            equals.
          </li>
          <li>
            <strong className="font-medium text-fg">% of DEX liquidity</strong> = value ÷ the total reserves of the token&apos;s DEX pools on up to three
            networks. Values above 1000% are shown as &gt;1000%.
          </li>
          <li>
            <strong className="font-medium text-fg">Impact</strong> is set by a fixed rule, not by a model. High: value of $50M or more, or $5M or more
            together with 10% of the circulating supply or 5 days of trading volume. Medium: $10M or more, or $1M or more together with 5% of the supply or 2.5
            days of volume. Everything else is Low.
          </li>
          <li>
            <strong className="font-medium text-fg">Network</strong> of a token comes from its contract addresses on CoinGecko. In the network ranking on the
            home page an unlock is counted once, on the network where the token has the most DEX liquidity.
          </li>
          <li>Amounts marked with &laquo;~&raquo; are estimates; exact amounts come from the project&apos;s own schedule.</li>
        </ul>
      </section>

      <section className="mt-8" aria-labelledby="updates">
        <SectionHeading id="updates">How often it is updated</SectionHeading>
        <p className={P}>
          The data is collected twice a day (morning and evening briefs), and the site is rebuilt after each run. Prices and market data show their state at
          the last update, not a live quote. Event dates can change: check the project&apos;s own announcements before acting on them.
        </p>
      </section>

      <section className="mt-8" aria-labelledby="disclaimer">
        <SectionHeading id="disclaimer">Not financial advice</SectionHeading>
        <p className={P}>
          Nothing on this site is investment advice or an invitation to buy or sell any asset. Figures can contain errors or become outdated. The site
          uses cookieless analytics only.
        </p>
      </section>

      <section className="mt-8" aria-labelledby="contact">
        <SectionHeading id="contact">Contact</SectionHeading>
        <p className={P}>
          Found a mistake or want to suggest an event? Email{" "}
          <a href="mailto:contact@tickcadence.com" className={LINK}>contact@tickcadence.com</a> or write to{" "}
          <ExternalLink follow href={X_URL} className={LINK}>@TickCadence on X</ExternalLink>.
        </p>
      </section>
    </article>
  );
}
