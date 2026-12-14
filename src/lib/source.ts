// Where build-time data comes from. Shared by src/lib/data.ts and scripts/fetch-data.ts.
//  - GITHUB_TOKEN set (CI): scripts/fetch-data.ts downloads export/ into .data/export before `next build`.
//  - otherwise: DATA_DIR, set DATA_DIR (a folder with export/ files, e.g. sample-data).
import { existsSync } from "node:fs";
import path from "node:path";

export const FETCHED_DIR = path.join(process.cwd(), ".data", "export");
/** CoinGecko market data for the tokens in export/tokens.json, written by scripts/fetch-market.ts (optional). */
export const MARKET_FILE = path.join(process.cwd(), ".data", "market.json");
const DEFAULT_LOCAL_DIR = path.join(process.cwd(), "sample-data");

export function resolveDataDir(): string {
  if (process.env.GITHUB_TOKEN) {
    if (!existsSync(FETCHED_DIR)) throw new Error(`GITHUB_TOKEN is set but ${FETCHED_DIR} is missing: run \`npm run fetch-data\` first`);
    return FETCHED_DIR;
  }
  const dir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : DEFAULT_LOCAL_DIR;
  if (!existsSync(path.join(dir, "index.json")))
    throw new Error(`no data source: set GITHUB_TOKEN or DATA_DIR (looked for ${path.join(dir, "index.json")})`);
  return dir;
}
