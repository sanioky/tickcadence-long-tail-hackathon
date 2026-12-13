// Home banner: the network with the biggest unlocks in the next 30 days (value of each unlock counted once, on the network
// with the most DEX liquidity). Build-time data, like the /unlocks pages. Links to that network's page.
import Link from "next/link";
import { CARD_GLOW } from "./card-styles";
import { platformName } from "@/lib/networks";
import type { NetworkLeader } from "@/lib/screener";
import { fmtUsd } from "@/lib/unlock";
import { plural } from "@/lib/format";

export function NetworkLeaderBanner({ leaders, days, hasPage }: { leaders: NetworkLeader[]; days: number; hasPage: (id: string) => boolean }) {
  const [lead, ...rest] = leaders;
  if (!lead) return null;
  const href = hasPage(lead.id) ? `/unlocks/${lead.id}` : "/unlocks";
  return (
    <section aria-labelledby="network-leader" className={`h-full rounded-lg border border-line bg-surface p-4 ${CARD_GLOW}`}>
      <h2 id="network-leader" className="text-xs font-medium tracking-wider text-muted uppercase">
        Unlock leader, next {days} days
      </h2>
      <Link href={href} className="mt-2 block rounded focus-visible:outline-2 focus-visible:outline-accent">
        <p className="text-lg leading-snug font-semibold text-fg">{platformName(lead.id)}</p>
        <p className="mt-1 font-mono text-3xl font-semibold tracking-tight text-fg tabular-nums sm:text-4xl">{fmtUsd(lead.valueUsd)}</p>
        <p className="mt-1 text-sm text-fg-2">
          {plural(lead.count, "unlock")}: {lead.top.map((t) => `${t.ticker} ${fmtUsd(t.valueUsd)}`).join(", ")}
        </p>
        {rest.length > 0 && (
          <p className="mt-2 text-xs text-muted">
            Then {rest.slice(0, 2).map((n) => `${platformName(n.id)} ${fmtUsd(n.valueUsd)}`).join(", ")}
          </p>
        )}
      </Link>
    </section>
  );
}
