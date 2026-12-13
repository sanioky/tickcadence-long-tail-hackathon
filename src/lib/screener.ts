// Rows of the /unlocks screener and the daily pressure chart: pure functions over upcoming unlocks and this build's market data.
import { eventEnd } from "./format";
import type { CalEvent, CoinMarket, Impact, Token } from "./schema";
import { unlockFacts } from "./unlock";

export interface UnlockRow {
  slug: string;
  date: string; // YYYY-MM-DD (UTC)
  time?: string;
  ticker: string;
  name?: string;
  valueUsd?: number; // tokens × build price
  circPct?: number; // % of circulating supply
  volumeDays?: number; // value ÷ 24h trading volume
  liquidityPct?: number; // value as % of DEX liquidity
  impact?: Impact;
  rank?: number; // CoinGecko market-cap rank at this build; undefined = unranked or no market data
  platforms: string[]; // CoinGecko asset platform ids the token lives on ("solana", "ethereum"…); empty = unknown
  homeNetwork?: string; // the one network the unlock is attributed to (see homeNetworkOf); undefined = cannot tell
}

/**
 * The network an unlock belongs to when ranking networks, so a multichain token is counted once, not on every network:
 * the network with the most DEX liquidity (export onchain.networks, biggest first); without liquidity data the token's only network;
 * undefined when it lives on several networks and we cannot tell which one matters.
 */
export function homeNetworkOf(token: Token | undefined): string | undefined {
  const platforms = token?.platforms ?? {};
  for (const n of token?.onchain?.networks ?? []) {
    if (n.platform) return n.platform;
    // older exports: match the contract address (only when unambiguous)
    const hit = Object.keys(platforms).filter((p) => platforms[p].toLowerCase() === n.address.toLowerCase());
    if (hit.length === 1) return hit[0];
  }
  const ids = Object.keys(platforms);
  return ids.length === 1 ? ids[0] : undefined;
}

/** Upcoming unlocks with their market shares, soonest first. `coinOf` / `tokenOf` read this build's market data and the export tokens. */
export function unlockRows(
  events: CalEvent[],
  coinOf: (id: string | undefined) => CoinMarket | undefined,
  tokenOf: (ticker: string) => Token | undefined,
  buildNow: number,
): UnlockRow[] {
  return events
    .filter((e) => e.type === "unlock" && e.verified && e.tickers[0] && eventEnd(e) > buildNow)
    .map((e) => {
      const ticker = e.tickers[0];
      const token = tokenOf(ticker);
      const home = homeNetworkOf(token);
      const coin = coinOf(e.coingeckoId);
      const f = unlockFacts(e, coin, buildNow, token);
      return {
        slug: e.slug,
        date: e.date,
        ...(e.time ? { time: e.time } : {}),
        ticker,
        ...(token?.name ? { name: token.name } : {}),
        ...(f.valueUsd !== undefined ? { valueUsd: f.valueUsd } : {}),
        ...(f.circPct !== undefined ? { circPct: f.circPct } : {}),
        ...(f.volumeDays !== undefined ? { volumeDays: f.volumeDays } : {}),
        ...(f.liquidityPct !== undefined ? { liquidityPct: f.liquidityPct } : {}),
        ...(e.impact ? { impact: e.impact } : {}),
        ...(coin?.marketCapRank ? { rank: coin.marketCapRank } : {}),
        platforms: Object.keys(token?.platforms ?? {}),
        ...(home ? { homeNetwork: home } : {}),
      };
    })
    .sort((a, b) => `${a.date} ${a.time ?? ""}`.localeCompare(`${b.date} ${b.time ?? ""}`));
}

export interface PressureDay {
  date: string;
  high: number;
  medium: number;
  low: number; // USD by impact (unlocks without impact count as low)
  items: { ticker: string; valueUsd: number; impact: Impact }[]; // the day's unlocks, biggest first (tooltip)
}

/** USD value of unlocks per UTC day for `days` days from `from` (YYYY-MM-DD), by impact. Days without unlocks are included with zeros. */
export function pressureByDay(rows: UnlockRow[], from: string, days: number): PressureDay[] {
  const start = Date.parse(`${from}T00:00:00Z`);
  const out: PressureDay[] = Array.from({ length: days }, (_, i) => ({
    date: new Date(start + i * 86_400_000).toISOString().slice(0, 10),
    high: 0,
    medium: 0,
    low: 0,
    items: [],
  }));
  const byDate = new Map(out.map((d) => [d.date, d]));
  for (const r of rows) {
    const d = byDate.get(r.date);
    if (!d || r.valueUsd === undefined) continue;
    d[r.impact ?? "low"] += r.valueUsd;
    d.items.push({ ticker: r.ticker, valueUsd: r.valueUsd, impact: r.impact ?? "low" });
  }
  for (const d of out) d.items.sort((a, b) => b.valueUsd - a.valueUsd);
  return out;
}

export const dayTotal = (d: PressureDay) => d.high + d.medium + d.low;

export interface NetworkCount {
  id: string; // CoinGecko asset platform id
  count: number; // upcoming unlocks of tokens that live on it
}

/** Networks of the listed tokens: Solana first, then the most unlocks first. */
export function networkCounts(rows: UnlockRow[]): NetworkCount[] {
  const m = new Map<string, number>();
  for (const r of rows) for (const p of r.platforms ?? []) m.set(p, (m.get(p) ?? 0) + 1);
  return [...m]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => (a.id === "solana" ? -1 : b.id === "solana" ? 1 : b.count - a.count || a.id.localeCompare(b.id)));
}

export interface NetworkLeader {
  id: string; // CoinGecko asset platform id
  valueUsd: number; // total value of the network's unlocks in the window
  count: number;
  top: { ticker: string; valueUsd: number }[]; // biggest first, up to 3
}

/** Networks ranked by the USD value of their unlocks from `from` (YYYY-MM-DD) for `days` days. Each unlock counts once (its home network). */
export function networkLeaders(rows: UnlockRow[], from: string, days: number): NetworkLeader[] {
  const end = new Date(Date.parse(`${from}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  const by = new Map<string, NetworkLeader & { all: { ticker: string; valueUsd: number }[] }>();
  for (const r of rows) {
    if (!r.homeNetwork || r.valueUsd === undefined || r.date < from || r.date >= end) continue;
    const n = by.get(r.homeNetwork) ?? { id: r.homeNetwork, valueUsd: 0, count: 0, top: [], all: [] };
    n.valueUsd += r.valueUsd;
    n.count++;
    n.all.push({ ticker: r.ticker, valueUsd: r.valueUsd });
    by.set(r.homeNetwork, n);
  }
  return [...by.values()]
    .map(({ all, ...n }) => ({ ...n, top: all.sort((a, b) => b.valueUsd - a.valueUsd).slice(0, 3) }))
    .sort((a, b) => b.valueUsd - a.valueUsd);
}

export interface LongTailItem {
  slug: string;
  ticker: string;
  name?: string;
  date: string;
  circPct: number;
  valueUsd: number;
}

/**
 * Unlocks of tokens outside the top `minRank` by market cap in the window from `from` (YYYY-MM-DD) for `days` days, ranked by the
 * share of circulating supply they add (for small tokens the relative size matters, not the dollar value). Unlocks under
 * `minValueUsd` are skipped: a few thousand dollars is not pressure. Unranked tokens count as long tail; no market data = not listed.
 * `homeNetwork`: only tokens whose home network (see homeNetworkOf: the most liquid one) is that network.
 */
export function longTailLeaders(rows: UnlockRow[], from: string, days: number, minRank: number, minValueUsd: number, limit = 3, homeNetwork?: string): LongTailItem[] {
  const end = new Date(Date.parse(`${from}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  return rows
    .filter((r) => (!homeNetwork || r.homeNetwork === homeNetwork) && r.date >= from && r.date < end && (r.rank ?? Infinity) > minRank && r.circPct !== undefined && (r.valueUsd ?? 0) >= minValueUsd)
    .map((r) => ({ slug: r.slug, ticker: r.ticker, ...(r.name ? { name: r.name } : {}), date: r.date, circPct: r.circPct!, valueUsd: r.valueUsd! }))
    .sort((a, b) => b.circPct - a.circPct)
    .slice(0, limit);
}
