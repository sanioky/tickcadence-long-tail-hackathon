import { IMPACT_LABEL, TYPE_LABEL } from "@/lib/format";
import type { CalEvent } from "@/lib/schema";

const base =
  "inline-flex items-center rounded px-1.5 py-0.5 text-xs leading-4 font-medium whitespace-nowrap";

export function TypeBadge({ type }: { type: CalEvent["type"] }) {
  return (
    <span className={`${base} bg-surface-2 text-fg-2`}>{TYPE_LABEL[type]}</span>
  );
}

export function ImpactBadge({ impact }: { impact?: CalEvent["impact"] }) {
  if (!impact) return null;
  const cls =
    impact === "high"
      ? "text-high border-high/40"
      : impact === "medium"
        ? "text-fg-2 border-line-2"
        : "text-muted border-line";
  return (
    <span className={`${base} border ${cls}`}>
      {IMPACT_LABEL[impact]} impact
    </span>
  );
}

export function UnconfirmedBadge() {
  return (
    <span
      className={`${base} border border-dashed border-warn/60 text-warn`}
      title="Extracted automatically from posts on X, not yet reviewed. The date may be wrong."
    >
      Unconfirmed
    </span>
  );
}

/** `children` (e.g. a status badge) go right after the impact badge. */
export function EventBadges({
  e,
  children,
}: {
  e: Pick<CalEvent, "type" | "impact" | "verified">;
  children?: React.ReactNode;
}) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <TypeBadge type={e.type} />
      <ImpactBadge impact={e.impact} />
      {children}
      {!e.verified && <UnconfirmedBadge />}
    </span>
  );
}

export function Tickers({ tickers }: { tickers: string[] }) {
  if (tickers.length === 0) return null;
  return (
    <span className="font-mono text-sm text-accent">
      {tickers.map((t) => `$${t}`).join(" ")}
    </span>
  );
}
