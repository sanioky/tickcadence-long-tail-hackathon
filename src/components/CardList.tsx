import type { ReactNode } from "react";

/** Rounded bordered card whose children are separated by hairlines: lists of links, rows, facts. overflow-hidden keeps row hover backgrounds inside the corners. */
export const CARD_LIST = "divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface";

export function CardList({ className = "", children }: { className?: string; children: ReactNode }) {
  return <ul className={`${CARD_LIST} ${className}`}>{children}</ul>;
}
