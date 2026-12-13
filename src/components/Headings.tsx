import type { ReactNode } from "react";

/** The page's single h1 (below the back link). */
export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="mt-1 text-2xl font-semibold leading-tight tracking-tight">{children}</h1>;
}

/** Section heading (h2) on inner pages. */
export function SectionHeading({ id, className = "", children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <h2 id={id} className={`text-base font-semibold ${className}`}>
      {children}
    </h2>
  );
}
