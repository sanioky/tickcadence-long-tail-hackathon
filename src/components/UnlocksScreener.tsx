"use client";
// Upcoming unlocks as a sortable, filterable table (md+) / cards (phones). Rows come from the server (src/lib/screener.ts);
// the prerendered HTML is the default view (soonest first, all impacts). Sorting and filtering run in the browser.
import Link from "next/link";
import { useMemo, useState } from "react";
import { fmtDay, IMPACT_LABEL, plural, ymdParts } from "@/lib/format";
import { platformName } from "@/lib/networks";
import { networkCounts } from "@/lib/screener";
import type { UnlockRow } from "@/lib/screener";
import type { Impact } from "@/lib/schema";
import { fmtPct, fmtPctCapped, fmtUsd } from "@/lib/unlock";
import { ImpactBadge } from "./Badges";
import { InfoTip } from "./InfoTip";
import { CARD_LIST } from "./CardList";
import { CheckboxSelect } from "./CheckboxSelect";
import { CHIP, CHIP_OFF, CHIP_ON, CHIP_SM, FILTER_CARD } from "./filter-styles";

type Key = "date" | "value" | "circ" | "volume" | "liquidity" | "impact";

const IMPACT_RANK: Record<Impact, number> = { high: 3, medium: 2, low: 1 };

const COLUMNS: {
  key: Key;
  label: string;
  hint?: string;
  align: "left" | "right";
}[] = [
  { key: "date", label: "Date", align: "left" },
  {
    key: "value",
    label: "Value",
    hint: "Tokens × current price",
    align: "right",
  },
  {
    key: "circ",
    label: "% circ. supply",
    hint: "Unlock size as a share of the circulating supply",
    align: "right",
  },
  {
    key: "volume",
    label: "vs 24h volume",
    hint: "Unlock value ÷ 24h trading volume",
    align: "right",
  },
  {
    key: "liquidity",
    label: "% DEX liquidity",
    hint: "Unlock value ÷ liquidity of the token's DEX pools (the networks listed on the event page)",
    align: "right",
  },
  {
    key: "impact",
    label: "Impact",
    hint: "Expected pressure of the unlock: high, medium or low, from its value and its size against the circulating supply and the daily trading volume",
    align: "left",
  },
];

function sortValue(r: UnlockRow, key: Key): number | string | undefined {
  switch (key) {
    case "date":
      return `${r.date} ${r.time ?? ""}`;
    case "value":
      return r.valueUsd;
    case "circ":
      return r.circPct;
    case "volume":
      return r.volumeDays;
    case "liquidity":
      return r.liquidityPct;
    case "impact":
      return r.impact ? IMPACT_RANK[r.impact] : undefined;
  }
}

/** Unlock value vs the daily volume: 0.072 → "7.2%", 12.4 → "12×". */
const fmtVol = (d: number) =>
  d < 1
    ? `${Number((d * 100).toPrecision(2))}%`
    : `${d >= 10 ? d.toFixed(0) : Number(d.toPrecision(2))}×`;

const dash = <span className="text-muted">-</span>;
const day = (r: UnlockRow) => fmtDay(ymdParts(r.date), false);

export function UnlocksScreener({ rows, hideNetwork = false }: { rows: UnlockRow[]; hideNetwork?: boolean }) {
  // Impact filter: several levels at once; none selected = "All" (picking All clears the levels, picking a level leaves All)
  const [levels, setLevels] = useState<Impact[]>([]);
  // Network filter: several at once, none selected = every network; a token matches when it lives on any selected network
  const [nets, setNets] = useState<string[]>([]);
  // Text filter: every word must occur in the ticker or the name, any case ("sx", "space", "$SXT time")
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: Key; dir: "asc" | "desc" }>({
    key: "date",
    dir: "asc",
  });

  const shown = useMemo(() => {
    const words = query
      .toLowerCase()
      .replace(/\$/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const list = rows.filter((r) => {
      if (
        levels.length > 0 &&
        !(r.impact !== undefined && levels.includes(r.impact))
      )
        return false;
      if (nets.length > 0 && !(r.platforms ?? []).some((p) => nets.includes(p)))
        return false;
      const text = `${r.ticker} ${r.name ?? ""}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
    const sign = sort.dir === "asc" ? 1 : -1;
    // rows without a value always go last, whatever the direction
    return [...list].sort((a, b) => {
      const x = sortValue(a, sort.key);
      const y = sortValue(b, sort.key);
      if (x === undefined || y === undefined)
        return x === y ? 0 : x === undefined ? 1 : -1;
      return (x < y ? -1 : x > y ? 1 : 0) * sign;
    });
  }, [rows, levels, nets, query, sort]);

  const setKey = (key: Key) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "date" ? "asc" : "desc" },
    );
  // Networks of the listed tokens for the dropdown: Solana first, then the most tokens first
  const netOptions = networkCounts(rows);
  const toggleNet = (p: string) =>
    setNets((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p]));
  const toggle = (f: Impact) =>
    setLevels((l) => (l.includes(f) ? l.filter((x) => x !== f) : [...l, f]));
  const counts = { all: rows.length, high: 0, medium: 0, low: 0 };
  for (const r of rows) if (r.impact) counts[r.impact]++;

  return (
    <div className="mt-3">
      {/* Same bordered bar as the home filters: impact buttons on the left, network select and the count on the right */}
      <div className={FILTER_CARD}>
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div
            className="flex flex-wrap gap-1.5 md:gap-2"
            role="group"
            aria-label="Filter by impact"
          >
            {(["all", "high", "medium", "low"] as const).map((f) => {
              const on = f === "all" ? levels.length === 0 : levels.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (f === "all" ? setLevels([]) : toggle(f))}
                  className={`${CHIP_SM} ${on ? CHIP_ON : CHIP_OFF}`}
                >
                  {f === "all" ? "All" : IMPACT_LABEL[f]}&nbsp;
                  <span className="text-muted">{counts[f]}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-fg-2 md:justify-end">
            <div className="relative w-52 max-w-full">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by name or ticker"
                aria-label="Filter by name or ticker"
                autoComplete="off"
                spellCheck={false}
                className={`min-h-11 w-full rounded-full border bg-surface pr-10 pl-3.5 text-sm text-fg placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent ${query ? "border-accent" : "border-line"}`}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear text filter"
                  onClick={() => setQuery("")}
                  className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <svg
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  >
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </button>
              )}
            </div>
            {!hideNetwork && (
            <CheckboxSelect
              name="Network"
              allLabel="All"
              options={netOptions.map((o) => ({
                id: o.id,
                label: platformName(o.id),
                count: o.count,
              }))}
              selected={nets}
              onToggle={toggleNet}
              onClear={() => setNets([])}
              panelClass="right-0"
            />
            )}
            <span className="hidden text-xs text-muted md:inline">
              {plural(shown.length, "unlock")}
            </span>
          </div>
        </div>
        {/* Phones: sort on the left, the count in the bottom right corner of the bar */}
        <div className="mt-2 flex items-end justify-between gap-2 text-sm text-fg-2 md:hidden">
          <div className="flex items-center gap-2">
            {/* Looks exactly like the Network button (same chip, padding, chevron); the real select is transparent on top, so phones still get their native picker */}
            <div
              className={`${CHIP} ${CHIP_OFF} relative w-40 justify-between gap-1.5 bg-surface`}
            >
              <span className="min-w-0 text-left leading-tight">
                <span className="block text-[10px] text-muted">Sort</span>
                <span className="block truncate">
                  {COLUMNS.find((c) => c.key === sort.key)?.label}
                </span>
              </span>
              <svg
                viewBox="0 0 16 16"
                aria-hidden="true"
                className="size-3.5 text-fg-2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
              <select
                id="unlock-sort"
                aria-label="Sort by"
                value={sort.key}
                onChange={(e) => setKey(e.target.value as Key)}
                className="absolute inset-0 size-full cursor-pointer rounded-full opacity-0"
              >
                {COLUMNS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() =>
                setSort((s) => ({
                  ...s,
                  dir: s.dir === "asc" ? "desc" : "asc",
                }))
              }
              className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface text-fg focus-visible:outline-2 focus-visible:outline-accent"
              aria-label={`Sort direction: ${sort.dir === "asc" ? "ascending" : "descending"}`}
            >
              {sort.dir === "asc" ? "↑" : "↓"}
            </button>
          </div>
          <span className="pb-3 text-xs text-muted">
            {plural(shown.length, "unlock")}
          </span>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-4 text-fg-2">No unlocks match this filter.</p>
      ) : (
        <>
          {/* Phones: one card per unlock */}
          <ul className={`${CARD_LIST} mt-3 md:hidden`}>
            {shown.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/events/${r.slug}`}
                  className="block min-h-11 px-3 py-3 hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-mono text-accent">${r.ticker}</span>
                    <span className="text-sm text-fg-2">{day(r)}</span>
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-mono tabular-nums">
                      {r.valueUsd !== undefined ? fmtUsd(r.valueUsd) : "-"}
                    </span>
                    {r.circPct !== undefined && (
                      <span className="text-fg-2">
                        {fmtPct(r.circPct)} circ.
                      </span>
                    )}
                    {r.volumeDays !== undefined && (
                      <span className="text-fg-2">
                        {fmtVol(r.volumeDays)} of 24h vol.
                      </span>
                    )}
                    {r.liquidityPct !== undefined && (
                      <span className="text-fg-2">
                        {fmtPctCapped(r.liquidityPct)} of DEX liq.
                      </span>
                    )}
                    <ImpactBadge impact={r.impact} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {/* Tablet and up: table with sortable headers */}
          <div className="mt-3 hidden overflow-x-auto rounded-lg border border-line bg-surface md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-fg-2">
                  <th scope="col" className="px-3 py-2 text-left font-medium">
                    Token
                  </th>
                  {COLUMNS.map((c) => (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={
                        sort.key === c.key
                          ? sort.dir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className={`px-1 py-1 font-medium ${c.align === "right" ? "text-right" : "text-left"}`}
                    >
                      <button
                        type="button"
                        onClick={() => setKey(c.key)}
                        className={`min-h-11 rounded pl-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${c.hint ? "pr-0" : "pr-2"}`}
                      >
                        {c.label}
                        <span
                          className="ml-0.5 text-xs text-accent"
                          aria-hidden
                        >
                          {sort.key === c.key
                            ? sort.dir === "asc"
                              ? "↑"
                              : "↓"
                            : ""}
                        </span>
                      </button>
                      {c.hint && (
                        <InfoTip label={c.label} fixed>
                          {c.hint}
                        </InfoTip>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((r) => (
                  <tr key={r.slug} className="hover:bg-surface-2">
                    <td className="px-3 py-2">
                      <Link
                        href={`/events/${r.slug}`}
                        className="font-mono text-accent hover:underline"
                      >
                        ${r.ticker}
                      </Link>
                      {r.name && (
                        <span className="ml-2 text-fg-2">{r.name}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-fg-2">
                      {day(r)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {r.valueUsd !== undefined ? fmtUsd(r.valueUsd) : dash}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {r.circPct !== undefined ? fmtPct(r.circPct) : dash}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {r.volumeDays !== undefined ? fmtVol(r.volumeDays) : dash}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">
                      {r.liquidityPct !== undefined
                        ? fmtPctCapped(r.liquidityPct)
                        : dash}
                    </td>
                    <td className="px-3 py-2">
                      <ImpactBadge impact={r.impact} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
