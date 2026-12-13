import Link from "next/link";
import type { ReactNode } from "react";
import { CardList } from "./CardList";

/** One row per month: label (+ optional note) on the left, item count on the right. Archive indexes of events and briefs. */
export function MonthList({ rows, className = "" }: { rows: { href: string; label: string; note?: ReactNode; count: string }[]; className?: string }) {
  return (
    <CardList className={className}>
      {rows.map((r) => (
        <li key={r.href}>
          <Link href={r.href} className="flex min-h-11 items-center justify-between gap-3 px-3 py-2.5 hover:bg-surface-2">
            <span className="text-fg">
              {r.label}
              {r.note}
            </span>
            <span className="text-sm text-muted tabular-nums">{r.count}</span>
          </Link>
        </li>
      ))}
    </CardList>
  );
}
