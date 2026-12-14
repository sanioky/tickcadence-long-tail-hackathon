// Zod schemas for data pipeline export/ (schemaVersion 1). Single source of truth for data types on the site.
// Unknown keys are stripped, so additive changes in data pipeline don't break the build.
// A breaking change in data pipeline bumps schemaVersion, and the literal below makes the build fail until the site is updated.
import { z } from "zod";

export const SCHEMA_VERSION = 1;

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");
const ym = z.string().regex(/^\d{4}-\d{2}$/, "expected YYYY-MM");

export const EVENT_TYPES = [
  "macro",
  "unlock",
  "listing",
  "delisting",
  "regulation",
  "etf",
  "upgrade",
  "exchange",
  "other",
] as const;
export const IMPACTS = ["low", "medium", "high"] as const;
export const NEWS_CATEGORIES = [
  "institutional",
  "regulation",
  "security",
  "macro",
  "onchain",
  "inflows",
  "outflows",
  "upgrade",
  "exchange",
  "other",
] as const;

export const IndexSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  generatedAt: z.iso.datetime(),
  calendar: z.string().min(1),
  tokens: z.string().min(1).optional(), // "tokens.json" (added 2026-12-02)
  briefMonths: z.array(ym),
});

const amount = z.number().positive();
const tickerKey = z.string().regex(/^[A-Z0-9]+$/, "expected an uppercase ticker");

export const TokenSchema = z.object({
  coingeckoId: z.string().min(1).nullable(), // null = not on CoinGecko (no market data)
  name: z.string().min(1).optional(),
  x: z.string().regex(/^[A-Za-z0-9_]{1,15}$/, "expected an X handle without @").optional(),
  maxSupply: amount.optional(),
  allocations: z.array(z.object({ name: z.string().min(1), tokens: amount })).optional(),
  // Networks of the token: CoinGecko asset platform id → contract address (optional; used by the /unlocks network filter)
  platforms: z.record(z.string().min(1), z.string().min(1)).optional(),
  // DEX liquidity (CoinGecko on-chain data), summed over the listed networks only; optional and never required by a page
  onchain: z
    .object({
      liquidityUsd: z.number().positive(),
      volume24hUsd: z.number().nonnegative(),
      updatedAt: z.iso.datetime(),
      networks: z.array(z.object({ network: z.string().min(1), platform: z.string().min(1).optional(), address: z.string().min(1), liquidityUsd: z.number().nonnegative() })).min(1),
    })
    .optional(),
});

/** export/tokens.json: owner-checked tokens of pipeline data/tokens.json. */
export const TokensSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  generatedAt: z.iso.datetime(),
  tokens: z.record(tickerKey, TokenSchema),
});

export const EventSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "expected lowercase slug"),
  date: ymd,
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "expected HH:MM")
    .optional(),
  title: z.string().min(1),
  type: z.enum(EVENT_TYPES),
  impact: z.enum(IMPACTS).optional(),
  tickers: z.array(z.string().min(1)),
  source: z.url().optional(),
  amount: z.string().optional(),
  usdM: z.number().nonnegative().optional(),
  supplyPct: z.number().nonnegative().optional(),
  // Unlocks (owner data in pipeline data/unlocks.json, added 2026-12-02)
  tokens: amount.optional(), // token count
  tokensExact: z.boolean().optional(), // false = estimate: show "~"
  coingeckoId: z.string().min(1).optional(), // owner-checked tokens only
  breakdown: z.array(z.object({ allocation: z.string().min(1), tokens: amount })).optional(),
  priceBeforeUnlock: z.number().positive().optional(), // USD at 00:00 UTC of the unlock date (past unlocks)
  priceChart: z
    .string()
    .regex(/^prices\/[a-z0-9-]+\.json$/, "expected prices/<slug>.json")
    .optional(), // price series around the unlock (PriceSeriesSchema, added 2026-12-04)
  description: z.string().optional(), // owner text, HTML subset (<br>, <strong>): render through an allow-list only
  verified: z.boolean(),
});

export const CalendarSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    generatedAt: z.iso.datetime(),
    events: z.array(EventSchema),
  })
  .superRefine((cal, ctx) => {
    const seen = new Set<string>();
    cal.events.forEach((e, i) => {
      if (seen.has(e.slug)) ctx.addIssue({ code: "custom", path: ["events", i, "slug"], message: `duplicate slug "${e.slug}"` });
      seen.add(e.slug);
      // /events/YYYY-MM is the monthly archive, so an event slug must never look like a month.
      if (/^\d{4}-\d{2}$/.test(e.slug))
        ctx.addIssue({ code: "custom", path: ["events", i, "slug"], message: `slug "${e.slug}" collides with a month archive URL` });
    });
  });

export const NewsItemSchema = z.object({
  // Missing only in briefs created before the rubric was added (2026-11-23 12:00 UTC).
  category: z.enum(NEWS_CATEGORIES).optional(),
  headline: z.string().min(1),
  why: z.string(),
  assets: z.array(z.string()),
  sources: z.array(z.url()),
});

export const BriefSchema = z.object({
  slug: z.string().regex(/^\d{4}-\d{2}-\d{2}-(morning|evening)$/, "expected YYYY-MM-DD-morning|evening"),
  at: z.iso.datetime(),
  kind: z.enum(["morning", "evening"]),
  news: z.array(NewsItemSchema),
  exchangeUpdates: z.array(z.object({ exchange: z.string().min(1), update: z.string().min(1) })),
  posts: z.array(z.string()),
});

export const BriefMonthSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    month: ym,
    briefs: z.array(BriefSchema),
  })
  .superRefine((m, ctx) => {
    m.briefs.forEach((b, i) => {
      if (!b.at.startsWith(m.month))
        ctx.addIssue({ code: "custom", path: ["briefs", i, "at"], message: `brief ${b.slug} is not in month ${m.month}` });
      if (!b.slug.startsWith(b.at.slice(0, 10)) || !b.slug.endsWith(b.kind))
        ctx.addIssue({ code: "custom", path: ["briefs", i, "slug"], message: `slug ${b.slug} does not match at/kind` });
    });
  });

/** export/prices/<slug>.json: USD price from 30 days before to 30 days after an unlock (4 h steps). */
export const PriceSeriesSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  slug: z.string().min(1),
  coingeckoId: z.string().min(1),
  from: z.iso.datetime(), // unlock − 30 days
  to: z.iso.datetime(), // unlock + 30 days (points end earlier while the window is open)
  complete: z.boolean(),
  points: z.array(z.tuple([z.number().int(), z.number().positive()])), // [unix seconds, USD]
});
export type PriceSeries = z.infer<typeof PriceSeriesSchema>;

// Build-time market data (scripts/fetch-market.ts → .data/market.json), not part of the data pipeline export.
// CoinGecko returns null for unknown values, so every number is nullable.
const num = z.number().nullable();
export const CoinMarketSchema = z.object({
  price: num,
  marketCap: num,
  marketCapRank: num, // CoinGecko rank by market cap (1 = biggest); null = unranked
  fdv: num,
  circulatingSupply: num,
  volume24h: num,
  change24h: num, // %
  change7d: num, // %
  lastUpdated: z.string().nullable(), // ISO, CoinGecko's own timestamp
});
export const MarketSchema = z.object({
  fetchedAt: z.iso.datetime(),
  coins: z.record(z.string().min(1), CoinMarketSchema), // key = CoinGecko id
});

export type ExportIndex = z.infer<typeof IndexSchema>;
export type Token = z.infer<typeof TokenSchema>;
export type CoinMarket = z.infer<typeof CoinMarketSchema>;
export type Market = z.infer<typeof MarketSchema>;
export type CalEvent = z.infer<typeof EventSchema> & {
  circPct?: number; // derived at build (src/lib/data.ts): upcoming unlock as % of circulating supply, from market data
};
export type EventType = CalEvent["type"];
export type Impact = (typeof IMPACTS)[number];
export type NewsItem = z.infer<typeof NewsItemSchema>;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];
export type Brief = z.infer<typeof BriefSchema>;

/** Parse or throw an Error naming the file and every failing path. */
export function parseOrThrow<T>(schema: z.ZodType<T>, raw: unknown, file: string): T {
  const r = schema.safeParse(raw);
  if (r.success) return r.data;
  const issues = r.error.issues
    .slice(0, 20)
    .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
  throw new Error(`Invalid data in ${file}:\n${issues}`);
}
