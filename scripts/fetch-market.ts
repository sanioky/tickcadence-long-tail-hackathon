// Build step (runs in `prebuild` after fetch-data): one CoinGecko call for every token in export/tokens.json
// (+ coingeckoId of calendar events) → .data/market.json. Values are as of this build; the site shows "data as of <time>".
// Never fails the build: on any error the file is not written and pages show only the fixed facts.
// Optional env COINGECKO_API_KEY (free Demo key) raises the rate limit; the public API works without it.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { CalendarSchema, IndexSchema, MarketSchema, TokensSchema, parseOrThrow, type Market } from "../src/lib/schema.ts";
import { MARKET_FILE, resolveDataDir } from "../src/lib/source.ts";

const readJson = async (dir: string, rel: string) => JSON.parse(await readFile(path.join(dir, rel), "utf8")) as unknown;

async function coinIds(): Promise<string[]> {
  const dir = resolveDataDir();
  const index = parseOrThrow(IndexSchema, await readJson(dir, "index.json"), "index.json");
  const ids = new Set<string>();
  if (index.tokens) {
    const tokens = parseOrThrow(TokensSchema, await readJson(dir, index.tokens), index.tokens);
    for (const t of Object.values(tokens.tokens)) if (t.coingeckoId) ids.add(t.coingeckoId);
  }
  const cal = parseOrThrow(CalendarSchema, await readJson(dir, index.calendar), index.calendar);
  for (const e of cal.events) if (e.coingeckoId) ids.add(e.coingeckoId);
  return [...ids].sort();
}

const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

async function main() {
  await rm(MARKET_FILE, { force: true }); // never build with an old file
  const ids = await coinIds();
  if (!ids.length) {
    console.log("fetch-market: no CoinGecko ids, skipped");
    return;
  }
  if (ids.length > 250) console.warn(`fetch-market: ${ids.length} ids, only the first 250 are fetched (one page)`);
  const url = new URL(`https://${process.env.COINGECKO_PLAN === "pro" ? "pro-api" : "api"}.coingecko.com/api/v3/coins/markets`);
  url.search = new URLSearchParams({
    vs_currency: "usd",
    ids: ids.slice(0, 250).join(","),
    per_page: "250",
    price_change_percentage: "24h,7d",
  }).toString();
  const headers: Record<string, string> = { accept: "application/json", "User-Agent": "tickcadence-site-build" };
  if (process.env.COINGECKO_API_KEY) headers[process.env.COINGECKO_PLAN === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = process.env.COINGECKO_API_KEY;

  let res: Response | undefined;
  for (let attempt = 1; attempt <= 3; attempt++) {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
    if (res.ok || (res.status !== 429 && res.status < 500)) break;
    console.warn(`fetch-market: CoinGecko ${res.status}, retry ${attempt}/3`);
    await new Promise((r) => setTimeout(r, 15_000 * attempt));
  }
  if (!res?.ok) throw new Error(`CoinGecko ${res?.status}: ${(await res?.text())?.slice(0, 200)}`);

  const rows = (await res.json()) as Record<string, unknown>[];
  const market: Market = { fetchedAt: new Date().toISOString(), coins: {} };
  for (const r of rows) {
    if (typeof r.id !== "string") continue;
    market.coins[r.id] = {
      price: n(r.current_price),
      marketCap: n(r.market_cap) || null, // 0 = unknown on CoinGecko
      marketCapRank: n(r.market_cap_rank),
      fdv: n(r.fully_diluted_valuation) || null,
      circulatingSupply: n(r.circulating_supply) || null,
      volume24h: n(r.total_volume),
      change24h: n(r.price_change_percentage_24h_in_currency),
      change7d: n(r.price_change_percentage_7d_in_currency),
      lastUpdated: typeof r.last_updated === "string" ? r.last_updated : null,
    };
  }
  parseOrThrow(MarketSchema, market, "market.json");
  await mkdir(path.dirname(MARKET_FILE), { recursive: true });
  await writeFile(MARKET_FILE, JSON.stringify(market, null, 1) + "\n");
  const missing = ids.filter((id) => !market.coins[id]);
  console.log(
    `fetch-market: ${Object.keys(market.coins).length}/${ids.length} coins -> ${MARKET_FILE}` +
      (missing.length ? ` (not on CoinGecko: ${missing.join(", ")})` : ""),
  );
}

main().catch((e) => {
  console.warn(`fetch-market failed, building without market data: ${(e as Error).message}`);
});
