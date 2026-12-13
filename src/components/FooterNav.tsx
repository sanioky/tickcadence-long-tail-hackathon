import Link from "next/link";
import { NAV } from "@/lib/nav";

/** Footer links to every section (same list as the header nav) plus About. */
const EXTRA = [
  ["/about", "About"],
] as const;

export function FooterNav() {
  return (
    <nav aria-label="Footer" className="page-col flex flex-wrap items-center justify-center gap-x-3 pt-4 text-sm text-fg-2 sm:justify-start sm:gap-x-5">
      {[...NAV, ...EXTRA].map(([href, label]) => (
        <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:text-fg">
          {label}
        </Link>
      ))}
    </nav>
  );
}
