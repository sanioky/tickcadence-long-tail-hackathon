// Unlock facts for event pages, the calendar row and the social card. Pure (no data access): callers pass the
// market data of this build (src/lib/data.ts getCoinMarket). Unlocks on the site are the owner's hand-checked entries
// (pipeline data/unlocks.json). Export `usdM` / `supplyPct` are not shown: `usdM` is the value on the day the entry was
// added (data pipeline uses it for impact); the site shows the value at the build price instead.
import { eventEnd, fmtDay, ymdParts } from "./format";
import type { CalEvent, CoinMarket, Token } from "./schema";

export interface UnlockFacts {
  upcoming: boolean; // false once the unlock day is over (no live value for past unlocks)
  amount?: string; // "101,630,000 BTW" or "~101.63M BTW"
  valueUsd?: number; // tokens × build price (upcoming only)
  circPct?: number; // % of circulating supply (upcoming only)
  volumeDays?: number; // value ÷ 24h volume (upcoming only)
  liquidityPct?: number; // value as % of the token's DEX liquidity (export onchain, upcoming only; can exceed 100)
  liquidityUsd?: number;
  liquidityNetworks?: string; // "Ethereum, Base": the networks the liquidity is summed over
  valueBeforeUnlock?: number; // tokens × price at 00:00 UTC of the unlock date (past only, export priceBeforeUnlock)
  changeSince?: number; // % price change from that price to this build (past only)
}

const group = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** 101630000 → "101.63M", 1.2e9 → "1.2B" (trailing zeros dropped). */
export function fmtCompact(n: number): string {
  const [div, unit] = n >= 1e9 ? [1e9, "B"] : n >= 1e6 ? [1e6, "M"] : n >= 1e3 ? [1e3, "K"] : [1, ""];
  return `${(n / div).toFixed(2).replace(/\.?0+$/, "")}${unit}`;
}

/** Exact counts in full ("12,971,457"), estimates compact with "~". */
export function fmtTokenAmount(tokens: number, exact: boolean): string {
  return exact ? group(String(Math.round(tokens))) : `~${fmtCompact(tokens)}`;
}

/** $256M, $1.2B, $85.4K, $940 */
export function fmtUsd(n: number): string {
  return n >= 1e3 ? `$${fmtCompact(n)}` : `$${Math.round(n)}`;
}

/** Token price: 4 significant digits below $1, cents above. */
export function fmtPrice(p: number): string {
  if (p >= 1) return `$${group(p.toFixed(2))}`; // two decimals: grouping never reaches them
  const s = String(Number(p.toPrecision(4)));
  return `$${/\.\d$/.test(s) ? `${s}0` : s === "0" || !s.includes(".") ? Number(s).toFixed(2) : s}`; // $0.60, not $0.6
}

/** +4.9% / −12.3% */
export const fmtChange = (pct: number) => `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`;

/** 10.19% / 0.31% / 0.004% */
export function fmtPct(pct: number): string {
  return `${pct >= 1 ? pct.toFixed(2).replace(/\.?0+$/, "") : Number(pct.toPrecision(2))}%`;
}

/** Like fmtPct, but anything above 1000% reads ">1000%" (thin DEX pools give absurd shares like 3845818%). */
export const fmtPctCapped = (pct: number) => (pct > 1000 ? ">1000%" : fmtPct(pct));

/** Unlock value vs 24h volume: 12.4 → "12 days of trading volume", 0.072 → "7.2% of daily trading volume". */
export const fmtVolume = (d: number) =>
  d >= 1
    ? `${d >= 10 ? d.toFixed(0) : Number(d.toPrecision(2))} ${d === 1 ? "day" : "days"} of trading volume`
    : `${Number((d * 100).toPrecision(2))}% of daily trading volume`;

/** Price at an instant (ms) from [unix seconds, USD] points: the nearest point within 4 h, else undefined. */
export function priceAt(points: [number, number][], at: number): number | undefined {
  let best: [number, number] | undefined;
  for (const p of points) if (!best || Math.abs(p[0] * 1000 - at) < Math.abs(best[0] * 1000 - at)) best = p;
  return best && Math.abs(best[0] * 1000 - at) <= 4 * 3600_000 ? best[1] : undefined;
}

const NETWORK_NAMES: Record<string, string> = {
  eth: "Ethereum",
  solana: "Solana",
  base: "Base",
  bsc: "BNB Chain",
  arbitrum: "Arbitrum",
  polygon_pos: "Polygon",
  optimism: "Optimism",
  avax: "Avalanche",
  "sui-network": "Sui",
  ton: "TON",
};
const networkName = (id: string) => NETWORK_NAMES[id] ?? id;

export function unlockFacts(e: CalEvent, coin: CoinMarket | undefined, buildNow: number, token?: Token): UnlockFacts {
  const ticker = e.tickers[0] ?? "";
  const upcoming = eventEnd(e) > buildNow;
  const facts: UnlockFacts = {
    upcoming,
    amount: e.tokens ? `${fmtTokenAmount(e.tokens, e.tokensExact === true)} ${ticker}`.trim() : e.amount,
  };
  if (!upcoming) {
    if (e.tokens && e.priceBeforeUnlock) facts.valueBeforeUnlock = e.tokens * e.priceBeforeUnlock;
    if (e.priceBeforeUnlock && coin?.price) facts.changeSince = (coin.price / e.priceBeforeUnlock - 1) * 100;
    return facts;
  }
  if (!e.tokens || !coin) return facts;
  if (coin.price) facts.valueUsd = e.tokens * coin.price;
  if (coin.circulatingSupply) facts.circPct = (e.tokens / coin.circulatingSupply) * 100;
  if (facts.valueUsd && coin.volume24h) facts.volumeDays = facts.valueUsd / coin.volume24h;
  const dex = token?.onchain;
  if (facts.valueUsd && dex) {
    facts.liquidityPct = (facts.valueUsd / dex.liquidityUsd) * 100;
    facts.liquidityUsd = dex.liquidityUsd;
    facts.liquidityNetworks = dex.networks.map((n) => networkName(n.network)).join(", ");
  }
  return facts;
}

/** Template paragraph (no model), also the meta description of unlock pages. */
export function unlockSummary(e: CalEvent, f: UnlockFacts, token: Token | undefined): string {
  const ticker = e.tickers[0];
  const who = token?.name ? `${token.name}${ticker ? ` ($${ticker})` : ""}` : ticker ? `$${ticker}` : "The project";
  const day = fmtDay(ymdParts(e.date));
  if (!f.amount) return `${who} token unlock on ${day}${e.time ? ` at ${e.time} UTC` : ""}.`;
  const amount = f.amount.replace(/^~/, "about ");
  if (!f.upcoming) {
    let s = `On ${day} ${who} unlocked ${amount}`;
    if (f.valueBeforeUnlock !== undefined) s += `, worth about ${fmtUsd(f.valueBeforeUnlock)} at the pre-unlock price`;
    s += ".";
    if (f.changeSince !== undefined) s += ` Since then the price has changed ${fmtChange(f.changeSince)}.`;
    return s;
  }
  let s = `On ${day}${e.time ? ` at ${e.time} UTC` : ""} ${who} unlocks ${amount}`;
  if (f.circPct !== undefined) s += ` (${fmtPct(f.circPct)} of circulating supply)`;
  if (f.valueUsd !== undefined) {
    s += `, worth about ${fmtUsd(f.valueUsd)} at the current price`;
    if (f.volumeDays !== undefined) s += `, or ${fmtVolume(f.volumeDays)}`;
  }
  return `${s}.`;
}
