// Build-time data access. Reads data pipeline export/ once per build worker (module-level cache) and validates it.
// Any invalid file throws, which fails `next build`; production keeps the last good deploy.
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  BriefMonthSchema,
  CalendarSchema,
  IndexSchema,
  MarketSchema,
  PriceSeriesSchema,
  TokensSchema,
  parseOrThrow,
  type Brief,
  type CalEvent,
  type Market,
  type PriceSeries,
  type Token,
} from "./schema";
import { MARKET_FILE, resolveDataDir } from "./source";
import { eventInstant } from "./format";
import { unlockFacts } from "./unlock";

export interface SiteData {
  generatedAt: string;
  buildNow: number; // build time, used for prerender; the browser switches to its own clock
  events: CalEvent[]; // sorted by instant ascending
  briefs: Brief[]; // newest first
  tokens: Record<string, Token>; // by ticker (export/tokens.json; empty in older exports)
  market: Market | null; // CoinGecko data fetched for this build; null = unavailable (show only fixed facts)
}

/** Market data is optional: a missing or broken file never fails the build. */
async function loadMarket(): Promise<Market | null> {
  try {
    return parseOrThrow(MarketSchema, JSON.parse(await readFile(MARKET_FILE, "utf8")), "market.json");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.warn(`market data ignored: ${(e as Error).message}`);
    return null;
  }
}

async function readJson(dir: string, rel: string): Promise<unknown> {
  const file = path.join(dir, rel);
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    throw new Error(`Cannot read ${file}: ${(e as Error).message}`);
  }
}

async function load(): Promise<SiteData> {
  const dir = resolveDataDir();
  const index = parseOrThrow(IndexSchema, await readJson(dir, "index.json"), "index.json");
  const calendar = parseOrThrow(CalendarSchema, await readJson(dir, index.calendar), index.calendar);
  const tokens = index.tokens ? parseOrThrow(TokensSchema, await readJson(dir, index.tokens), index.tokens).tokens : {};

  const briefs: Brief[] = [];
  for (const month of index.briefMonths) {
    const rel = `briefs/${month}.json`;
    const m = parseOrThrow(BriefMonthSchema, await readJson(dir, rel), rel);
    if (m.month !== month) throw new Error(`Invalid data in ${rel}: month is ${m.month}`);
    briefs.push(...m.briefs);
  }
  const slugs = new Set<string>();
  for (const b of briefs) {
    if (slugs.has(b.slug)) throw new Error(`Invalid data: duplicate brief slug ${b.slug}`);
    slugs.add(b.slug);
  }

  const buildNow = Date.now();
  const market = await loadMarket();
  const events: CalEvent[] = calendar.events.map((e) => {
    if (e.type !== "unlock") return e;
    const { circPct } = unlockFacts(e, e.coingeckoId ? market?.coins[e.coingeckoId] : undefined, buildNow);
    return circPct !== undefined ? { ...e, circPct } : e;
  });

  return {
    generatedAt: index.generatedAt,
    buildNow,
    events: events.sort((a, b) => eventInstant(a).getTime() - eventInstant(b).getTime()),
    briefs: briefs.sort((a, b) => b.at.localeCompare(a.at)),
    tokens,
    market,
  };
}

let cache: Promise<SiteData> | undefined;
export function getData(): Promise<SiteData> {
  if (process.env.NODE_ENV === "development") return load(); // next dev: re-read DATA_DIR on every request
  cache ??= load();
  return cache;
}

export const getBuildNow = async () => (await getData()).buildNow;
export const getEvents = async () => (await getData()).events;
export const getEvent = async (slug: string) => (await getData()).events.find((e) => e.slug === slug);
export const getBriefs = async () => (await getData()).briefs;
export const getBrief = async (slug: string) => (await getData()).briefs.find((b) => b.slug === slug);
export const getToken = async (ticker: string): Promise<Token | undefined> => (await getData()).tokens[ticker];

/** Market data of a CoinGecko id as of this build, with the fetch time ("data as of"). */
export async function getCoinMarket(coingeckoId: string | undefined) {
  const { market } = await getData();
  const coin = coingeckoId ? market?.coins[coingeckoId] : undefined;
  return coin && market ? { ...coin, fetchedAt: market.fetchedAt } : undefined;
}

/** Price series around an unlock (export prices/<slug>.json). Optional: missing or broken → undefined, never fails the build. */
export async function getPriceSeries(e: CalEvent): Promise<PriceSeries | undefined> {
  if (!e.priceChart) return undefined;
  try {
    const s = parseOrThrow(PriceSeriesSchema, JSON.parse(await readFile(path.join(resolveDataDir(), e.priceChart), "utf8")), e.priceChart);
    return s.slug === e.slug && s.points.length >= 2 ? s : undefined;
  } catch (err) {
    console.warn(`price chart ignored: ${(err as Error).message}`);
    return undefined;
  }
}

// Monthly archives. Month key = "YYYY-MM": UTC date of the event, UTC month of the brief.
const groupByMonth = <T,>(items: T[], key: (x: T) => string) => {
  const m = new Map<string, T[]>();
  for (const x of items) {
    const k = key(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(x);
  }
  return m;
};
/** Event months, ascending; events inside in chronological order. */
export const getEventMonths = async () =>
  [...groupByMonth(await getEvents(), (e) => e.date.slice(0, 7))].sort(([a], [b]) => a.localeCompare(b));
/** Brief months, newest first; briefs inside newest first. */
export const getBriefMonths = async () =>
  [...groupByMonth(await getBriefs(), (b) => b.at.slice(0, 7))].sort(([a], [b]) => b.localeCompare(a));
