// Home block: unlocks of tokens outside the top 100 by market cap, ranked by the share of circulating supply they add.
// Build-time data (CoinGecko market data of this build + hand-compiled unlock schedules). Each item links to its event page.
import Link from "next/link";
import { CoinGeckoLink } from "./ExternalLink";
import { CARD_GLOW } from "./card-styles";
import { fmtDay, ymdParts } from "@/lib/format";
import type { LongTailItem } from "@/lib/screener";
import { fmtPct, fmtUsd } from "@/lib/unlock";

/** `spotlight`: temporary highlight (top of the home page, accent border + hackathon pill), see SPOTLIGHT_UNTIL in app/page.tsx. */
export function LongTailBanner({
  items,
  solanaItems = [],
  days,
  minRank,
  spotlight = false,
}: {
  items: LongTailItem[];
  solanaItems?: LongTailItem[];
  days: number;
  minRank: number;
  spotlight?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <section
      aria-labelledby="long-tail"
      className={`rounded-lg border p-4 ${spotlight ? "border-accent/60 bg-accent/5" : "border-line bg-surface"}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2
          id="long-tail"
          className="text-xs font-medium tracking-wider text-muted uppercase"
        >
          Long-tail unlock pressure, next {days} days
        </h2>
        {spotlight && (
          <span className="rounded-full border border-accent/60 px-2 py-0.5 text-xs leading-4 font-medium whitespace-nowrap text-accent">
            CoinGecko Long Tail hackathon
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-fg-2">
        Ranked by the share of circulating supply each unlock adds, largest
        first (not by date), among tracked tokens outside the top {minRank} by
        market cap.
      </p>
      <ItemList
        items={items}
        label="Largest long-tail unlocks by share of circulating supply"
      />
      {solanaItems.length > 0 && (
        /* Gradient frame (1px, Solana-like purple to green) around the Solana row: the only coloured frame on the block, so it reads as its own section. */
        <div className="mt-4 rounded-lg bg-linear-to-r from-[#9945FF]/70 to-[#14F195]/70 p-px">
          <div className="rounded-[7px] bg-bg/95 bg-linear-to-br from-[#9945FF]/10 via-transparent to-[#14F195]/10 p-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="rounded-full bg-linear-to-r from-[#B07CFF] to-[#14F195] px-2.5 py-0.5 text-xs leading-4 font-bold tracking-wide text-bg uppercase">
                Solana
              </span>
              <h3 className="text-sm font-medium text-fg">
                Mainly traded on Solana, same ranking
              </h3>
            </div>
            <ItemList
              items={solanaItems}
              label="Largest long-tail unlocks on Solana by share of circulating supply"
            />
          </div>
        </div>
      )}
      {spotlight && (
        <p className="mt-3 text-xs text-muted">
          Built for the CoinGecko API Long Tail hackathon on Solana. Market data
          by <CoinGeckoLink />.
        </p>
      )}
    </section>
  );
}

/** Ranked cards (an ordered list: the order is the point). The place is shown as #1, #2, #3; the unlock date is a separate, labelled line. */
function ItemList({ items, label }: { items: LongTailItem[]; label: string }) {
  return (
    <ol aria-label={label} className="mt-3 grid gap-3 sm:grid-cols-3">
      {items.map((t, i) => (
        <li key={t.slug}>
          <Link
            href={`/events/${t.slug}`}
            className={`block h-full rounded-lg border border-line bg-bg p-3 focus-visible:outline-2 focus-visible:outline-accent ${CARD_GLOW}`}
          >
            <span className="flex items-baseline gap-2">
              <span className="font-mono text-xs font-medium text-accent tabular-nums">
                #{i + 1}
              </span>
              <span className="text-sm font-semibold text-fg">
                ${t.ticker}
                {t.name && (
                  <span className="ml-1.5 font-normal text-muted">
                    {t.name}
                  </span>
                )}
              </span>
            </span>
            <span className="mt-1 block font-mono text-2xl font-semibold tracking-tight text-fg tabular-nums">
              {fmtPct(t.circPct)}
            </span>
            <span className="block text-xs text-muted">
              of circulating supply
            </span>
            <span className="mt-2 block text-sm text-fg-2">
              {fmtUsd(t.valueUsd)} · unlocks {fmtDay(ymdParts(t.date), false)}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
