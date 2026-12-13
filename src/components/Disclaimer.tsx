/** Site disclaimer with the info icon (footer and mobile menu). */
export function Disclaimer() {
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-fg">
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="8" cy="8" r="6.75" />
        <path d="M8 7.25v4" />
        <circle cx="8" cy="4.75" r="0.5" fill="currentColor" stroke="none" />
      </svg>
      Not financial advice. Information only.
    </p>
  );
}
