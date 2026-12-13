import type { ReactNode } from "react";
import { InfoTip } from "./InfoTip";

/** label, value, and options: `top` aligns a multi-line row to its top edge (default: centred); `hint` adds an "i" popup next to the label. */
export type Fact = [label: string, value: ReactNode, opts?: { top?: boolean; hint?: string }];

/**
 * Label/value table as a card (<dl>): one row per fact, label in a fixed column.
 * `mono`: values in tabular mono (numbers). `labels="content"`: labels are data (e.g. allocation names), so they are brighter than field names.
 */
export function FactTable({
  rows,
  mono = false,
  labels = "field",
  className = "",
}: {
  rows: Fact[];
  mono?: boolean;
  labels?: "field" | "content";
  className?: string;
}) {
  // No overflow-hidden (unlike CardList): the info popups extend past the card.
  return (
    <dl className={`divide-y divide-line rounded-lg border border-line bg-surface ${className}`}>
      {rows.map(([label, value, opts], i) => (
        <div
          key={i}
          className={`grid grid-cols-[7.5rem_1fr] ${opts?.top ? "items-start" : "items-center"} gap-3 px-3 py-2.5 text-sm sm:grid-cols-[10rem_1fr]`}
        >
          <dt className={`relative whitespace-pre-line ${labels === "content" ? "text-fg-2" : "text-muted"}`}>
            {label}
            {opts?.hint && <InfoTip label={label}>{opts.hint}</InfoTip>}
          </dt>
          <dd className={`min-w-0 wrap-break-word text-fg ${mono ? "font-mono tabular-nums" : ""}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
