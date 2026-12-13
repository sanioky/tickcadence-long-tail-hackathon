/** X (Twitter) logo mark, inherits text color. */
export function XLogo({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export const X_URL = "https://x.com/TickCadence";

/** "Follow @TickCadence" pill (footer and mobile menu). */
export function FollowOnX({ className = "" }: { className?: string }) {
  return (
    <a
      href={X_URL}
      target="_blank"
      rel="noopener"
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-line-2 px-4 text-sm font-medium text-fg hover:border-fg-2 ${className}`}
    >
      <XLogo />
      Follow @TickCadence
    </a>
  );
}
