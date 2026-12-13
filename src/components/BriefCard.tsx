import Link from "next/link";
import { fmtDay, NEWS_CATEGORY, utcParts } from "@/lib/format";
import type { Brief } from "@/lib/schema";

export const briefTitle = (b: Brief) => `${b.kind === "morning" ? "Morning" : "Evening"} brief, ${fmtDay(utcParts(new Date(b.at)))}`;

/**
 * Fallback summary for briefs without news items (price snapshot only): the first X post
 * without its title line and the "Thread" pointer.
 */
export function briefSnapshotLines(b: Brief, max = 3): string[] {
  const first = b.posts[0] ?? "";
  return first
    .split("\n")
    .slice(1)
    .map((l) => l.trim())
    .filter((l) => l && !/^thread\b/i.test(l))
    .slice(0, max);
}

/** Plain-text summary for meta descriptions. */
export function briefDescription(b: Brief): string {
  if (b.news.length)
    return b.news
      .slice(0, 3)
      .map((n) => n.headline)
      .join(". ");
  const lines = briefSnapshotLines(b, 5).map((l) => l.replace(/[\u{1F7E2}\u{1F534}]\s*/gu, ""));
  return `${briefTitle(b)}. Market snapshot: ${lines.join("; ")}.`;
}

export function BriefCard({ brief }: { brief: Brief }) {
  const top = brief.news.slice(0, 3);
  const snapshot = top.length ? [] : briefSnapshotLines(brief);
  return (
    <Link
      href={`/briefs/${brief.slug}`}
      className="block rounded-lg border border-line bg-surface p-4 hover:border-line-2 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <p className="text-sm font-medium text-fg-2">{briefTitle(brief)}</p>
      <ul className="mt-2 space-y-1.5">
        {top.map((n, i) => (
          <li key={i} className="flex gap-2 text-sm leading-snug text-fg">
            <span aria-hidden className="shrink-0 text-muted">
              {n.category ? NEWS_CATEGORY[n.category].icon : "·"}
            </span>
            <span>{n.headline}</span>
          </li>
        ))}
      </ul>
      {snapshot.length > 0 && (
        <ul className="mt-2 space-y-1 font-mono text-sm text-fg tabular-nums">
          {snapshot.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {brief.news.length > top.length && <p className="mt-2 text-xs text-muted">+{brief.news.length - top.length} more</p>}
    </Link>
  );
}
