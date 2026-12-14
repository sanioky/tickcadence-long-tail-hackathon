// CI step (runs as `prebuild`): download the data pipeline export/ via GitHub API into .data/export and validate it.
// Without GITHUB_TOKEN it does nothing: local builds read DATA_DIR (set DATA_DIR).
// Runs on Node 24 with native TypeScript type stripping (see .nvmrc).
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { BriefMonthSchema, CalendarSchema, IndexSchema, PriceSeriesSchema, TokensSchema, parseOrThrow } from "../src/lib/schema.ts";
import { FETCHED_DIR } from "../src/lib/source.ts";

// Repository of the data pipeline (private). Set DATA_REPO as "owner/name"; not used in the public demo (use DATA_DIR=sample-data).
const REPO = process.env.DATA_REPO ?? "";
const token = process.env.GITHUB_TOKEN;

async function fetchJson(rel: string): Promise<unknown> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/export/${rel}`, {
    headers: {
      Accept: "application/vnd.github.raw",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "tickcadence-site-build",
    },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for export/${rel}: ${(await res.text()).slice(0, 200)}`);
  const text = await res.text();
  await mkdir(path.dirname(path.join(FETCHED_DIR, rel)), { recursive: true });
  await writeFile(path.join(FETCHED_DIR, rel), text);
  return JSON.parse(text);
}

async function main() {
  if (!token) {
    console.log("fetch-data: GITHUB_TOKEN not set, using local DATA_DIR");
    return;
  }
  await rm(FETCHED_DIR, { recursive: true, force: true });
  const index = parseOrThrow(IndexSchema, await fetchJson("index.json"), "index.json");
  const cal = parseOrThrow(CalendarSchema, await fetchJson(index.calendar), index.calendar);
  if (index.tokens) parseOrThrow(TokensSchema, await fetchJson(index.tokens), index.tokens);
  let charts = 0;
  for (const e of cal.events) {
    if (!e.priceChart) continue;
    // Optional: a missing or broken chart never fails the build (the page shows no chart)
    try {
      parseOrThrow(PriceSeriesSchema, await fetchJson(e.priceChart), e.priceChart);
      charts++;
    } catch (err) {
      console.warn(`fetch-data: chart ignored: ${(err as Error).message}`);
    }
  }
  let briefs = 0;
  for (const month of index.briefMonths) {
    const rel = `briefs/${month}.json`;
    briefs += parseOrThrow(BriefMonthSchema, await fetchJson(rel), rel).briefs.length;
  }
  console.log(`fetch-data: ${cal.events.length} events, ${charts} price charts, ${briefs} briefs -> ${FETCHED_DIR}`);
}

main().catch((e) => {
  console.error(`fetch-data failed: ${(e as Error).message}`);
  process.exitCode = 1;
});
