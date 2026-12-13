"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/nav";

/** Sections that carry the blue "NEW" tag in the nav. Remove the href once the section is no longer new. */
const NEW_HREFS: readonly string[] = ["/unlocks"];

export function NewBadge({ href }: { href: string }) {
  if (!NEW_HREFS.includes(href)) return null;
  return (
    <span className="ml-0.5 inline-block rounded-full bg-accent px-1 align-top text-[8px] leading-3 font-bold tracking-wide text-bg uppercase">
      New
    </span>
  );
}

/** Section is active on its own page and on every page below it (/events/2026-12, /briefs/<slug>); Home only on "/". */
export function isActive(pathname: string, href: string) {
  const path = pathname.replace(/\/$/, "") || "/";
  return href === "/"
    ? path === "/"
    : path === href || path.startsWith(`${href}/`);
}

/**
 * Header nav links. Active item: full-contrast text and a 2 px accent bar on the header's bottom edge, like a tab
 * (no weight change, so nothing shifts). Hover: a soft blurred glow around the text (text-shadow).
 * Bar offset -9px: header row 70 px (layout.tsx h-17.5), link 44 px centred, nav moved down 4 px (translate-y-1)
 * → (70 - 44) / 2 - 4 = 9 px from the link's bottom to the header's bottom border.
 */
export function NavLinks() {
  const pathname = usePathname();
  return NAV.map(([href, label]) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        // Hover "lamp": ::before is a soft radial light filling the link box, behind the text (isolate + -z-10), faded in.
        // Size: before:inset-* (negative = beyond the link). Strength: alpha in rgb(.../0.22). Softness: radial-gradient stops.
        className={`relative isolate flex min-h-11 items-center px-1 transition-colors duration-150 before:pointer-events-none before:absolute before:-inset-x-8 before:-inset-y-4 before:-z-10 before:rounded-full before:bg-[radial-gradient(closest-side,rgb(231_234_238/0.22),transparent)] before:opacity-0 before:transition-opacity before:duration-200 hover:text-fg hover:before:opacity-100 min-[400px]:px-2 motion-reduce:transition-none motion-reduce:before:transition-none ${
          active
            ? "text-fg after:absolute after:inset-x-1 after:-bottom-2.25 after:h-0.5 after:rounded-t-full after:bg-accent min-[400px]:after:inset-x-2"
            : ""
        }`}
      >
        <span>
          {label}
          <NewBadge href={href} />
        </span>
      </Link>
    );
  });
}
