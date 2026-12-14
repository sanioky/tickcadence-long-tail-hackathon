# TickCadence

**Live: https://tickcadence.com** · X: [@TickCadence](https://x.com/TickCadence)

A crypto catalyst calendar built on CoinGecko data: token unlocks, US macro releases (FOMC, CPI, NFP), listings and upgrades in one calendar, in your time zone.
Submission for the CoinGecko API **Long Tail** hackathon (Superteam Earn).

## What it does

- **Token unlock screener** (`/unlocks`, `/unlocks/solana`, one page per network): every upcoming unlock with its USD value at today's price,
  share of circulating supply, size versus 24h trading volume, and size versus DEX liquidity, plus a High / Medium / Low impact label.
- **Long-tail unlock pressure** (home page): unlocks of tokens outside the top 100 by market cap, ranked by how much of the circulating supply they add.
  For small tokens the relative size matters more than the dollar value.
- **Unlock leader** (home page): the network with the biggest unlocks in the next 30 days. A multichain token counts once, on the network with the most DEX liquidity.
- **Event pages** with a price chart 30 days before and after each unlock, market data table and, for macro releases, the release time in UTC, ET and your time zone.
- **Macro pages** (`/macro/fomc`, `/cpi`, `/nfp`) and daily market briefs.

## What is new since 1 Dec

TickCadence existed before the hackathon as a catalyst calendar (macro releases FOMC / CPI / NFP, daily briefs, price ticker, SEO). Everything below was built from 1 Dec 2026 and is the hackathon entry:

- **CoinGecko market data at build time** (3 Dec): every unlock is priced from live `/coins/markets` data (price, supply, volume, market cap rank), not from stored numbers.
- **Unlock data model** (2-4 Dec): unlock schedules in `unlocks.json` and token facts in `tokens.json`, a 30 day price chart around each unlock, pre-unlock price and move for past unlocks.
- **On-chain data** (8-9 Dec): DEX liquidity of each unlock token from the CoinGecko on-chain API, networks and contract addresses from asset platforms, unlock size as a share of circulating supply, daily volume and DEX liquidity, and a High / Medium / Low impact label.
- **Unlock screener** (8 Dec): `/unlocks` with a daily unlock value chart, network filter, text search and sorting.
- **Network pages** (9 Dec): `/unlocks/[network]`, including `/unlocks/solana`, and the unlock leader banner on the home page.
- **Long-tail unlock pressure** (12 Dec): the home page block ranking tokens outside the top 100 by share of circulating supply added, with a separate Solana row.

## Screenshots

![Long-tail unlock pressure on the home page, with a Solana row](docs/screenshots/long-tail-unlock-pressure.png)

![Solana token unlocks page with a 30-day unlock value chart](docs/screenshots/solana-unlocks.png)

![Unlock event page: size versus circulating supply, trading volume and DEX liquidity](docs/screenshots/unlock-event-page.png)

## How CoinGecko data is used

| Where | Endpoint | Used for |
|---|---|---|
| Site build (`scripts/fetch-market.ts`) | `/coins/markets` | price, market cap, **market cap rank**, FDV, circulating supply, 24h volume, 24h/7d change. Every number on an unlock page is recomputed from the live price and supply at each build |
| Data pipeline (separate private repo) | `/onchain/networks`, `/onchain/networks/{network}/tokens/{address}` | DEX liquidity per token and network, to show an unlock as a share of liquidity and to find a token's home network |
| Pipeline | `/coins/{id}` | asset platforms and contract addresses: which networks a token lives on (the Solana-only filter) |
| Pipeline | `/coins/{id}/market_chart/range`, `/coins/{id}/history`, `/simple/price` | price series around each unlock and the price before it |

Unlock schedules themselves (dates, token amounts, allocations) are compiled by hand from primary sources: project docs, announcements, vesting contracts.
They are not copied from aggregators.

## How Solana is used

- Every unlock is tagged with the networks the token lives on, from CoinGecko asset platforms. Solana has its own page, `/unlocks/solana`, always.
- Solana is the first network queried when looking for a token's DEX liquidity (CoinGecko on-chain API), then the other networks it lives on.
- The unlock screener has a network filter, and tokens that live only on Solana are easy to separate from multichain ones.

## Architecture

```
data pipeline (separate private repo): X + CoinGecko + Gemini, runs twice a day  ->  export/*.json (versioned contract, Zod-validated)
this repo: Next.js 16 static export  ->  Cloudflare Pages
```

This repo is presentation only. It reads the export at build time, validates it with Zod (invalid data fails the build) and renders static HTML.
There is no runtime backend. Market numbers are as of the last build (twice a day) and every page says so.

Stack: Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind v4, Zod. Node 24.

## Run it locally

`sample-data/` is a snapshot of the public export (what the site publishes), so the project runs without access to the private pipeline.

```bash
npm install
cp .env.example .env            # optional, see "Environment variables"
DATA_DIR=sample-data npm run dev        # http://localhost:3000
DATA_DIR=sample-data npm run build      # static site in out/
```

PowerShell: `$env:DATA_DIR="sample-data"; npm run dev`. The market fetch script reads the shell environment, so set `COINGECKO_API_KEY` there (`$env:COINGECKO_API_KEY="..."`); `.env` is picked up by Next.js only.

Environment variables:

| Variable | Purpose |
|---|---|
| `DATA_DIR` | folder with the export (`index.json`, `calendar.json`, `tokens.json`, `briefs/`, `prices/`); use `sample-data` |
| `COINGECKO_API_KEY` | CoinGecko key for the build-time market call (the public API works without one, with lower limits) |
| `COINGECKO_PLAN` | `pro` for a Pro/Analyst key (switches the host and the header) |

The snapshot ages: the live site always has the latest data. Unlock values and impact are recomputed at build time, so the numbers still match the current market.

Not financial advice. Information only.
