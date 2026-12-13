import Link from "next/link";

/** "← Home"-style back link at the top of inner pages. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="-ml-1 inline-flex min-h-11 items-center px-1 text-sm text-fg-2 hover:text-fg">
      ← {children}
    </Link>
  );
}

type Side = { href: string; label: string } | undefined;

/** Previous / next pair at the bottom of a page (older on the left, newer on the right). */
export function PrevNext({ prev, next, prevHint, nextHint, label }: { prev: Side; next: Side; prevHint: string; nextHint: string; label: string }) {
  if (!prev && !next) return null;
  return (
    <nav className="mt-8 grid grid-cols-2 gap-3 text-sm" aria-label={label}>
      {prev ? (
        <Link href={prev.href} className="flex min-h-11 flex-col justify-center rounded-lg border border-line px-3 py-2 hover:border-line-2">
          <span className="text-xs text-muted">← {prevHint}</span>
          <span className="text-fg-2">{prev.label}</span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next.href} className="flex min-h-11 flex-col justify-center rounded-lg border border-line px-3 py-2 text-right hover:border-line-2">
          <span className="text-xs text-muted">{nextHint} →</span>
          <span className="text-fg-2">{next.label}</span>
        </Link>
      )}
    </nav>
  );
}
