"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Disclaimer } from "./Disclaimer";
import { NAV } from "@/lib/nav";
import { isActive, NewBadge } from "./NavLinks";
import { FollowOnX } from "./XLogo";

/** One bar of the menu icon: 20 x 1.75 px, centred in the button; `open` moves it into the cross. */
const bar =
  "absolute left-1/2 top-1/2 h-[1.75px] w-5 -translate-x-1/2 rounded-full bg-current transition-[translate,rotate,opacity] duration-200 ease-out motion-reduce:transition-none";

/**
 * Phone navigation (< 640 px; the inline nav takes over from sm). The menu button in the header toggles a full-screen sheet
 * that opens under the header (header z-40, sheet z-35), so the logo, tagline and the button stay in place and the
 * three bars animate into a cross. Closes on the button, a link tap, Escape or a route change.
 * The sheet is portalled to <body>: the header's backdrop-filter would otherwise make it the containing block of position: fixed.
 */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const toggle = useRef<HTMLButtonElement>(null);

  // Close when the route changes (also covers browser back/forward while open).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    // Lock page scroll behind the sheet and close on Escape (focus then goes back to the menu button).
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    // Rotating or resizing to >= 640 px shows the inline nav: close the sheet so the scroll lock goes too.
    const wide = window.matchMedia("(width >= 40rem)");
    const onWide = () => wide.matches && setOpen(false);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <>
      <button
        ref={toggle}
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((o) => !o)}
        className="relative -mr-2 size-11 text-fg focus-visible:outline-2 focus-visible:outline-accent sm:hidden"
      >
        {/* Closed: bars 6 px apart. Open: top and bottom meet in the middle and turn ±45°, the middle one fades out. */}
        <span aria-hidden="true" className={`${bar} ${open ? "-translate-y-1/2 rotate-45" : "-translate-y-[calc(50%+6px)]"}`} />
        <span aria-hidden="true" className={`${bar} -translate-y-1/2 ${open ? "opacity-0" : ""}`} />
        <span aria-hidden="true" className={`${bar} ${open ? "-translate-y-1/2 -rotate-45" : "-translate-y-[calc(50%-6px)]"}`} />
      </button>

      {open &&
        createPortal(
          <div
            id="mobile-menu"
            className="fixed inset-0 z-35 flex flex-col overflow-y-auto bg-bg/90 pt-(--header-h) backdrop-blur-xl backdrop-saturate-150 sm:hidden"
          >
            <nav aria-label="Main" className="page-col pt-2">
              <ul>
                {NAV.map(([href, label]) => {
                  const active = isActive(pathname, href);
                  return (
                    <li key={href} className="border-b border-line">
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpen(false)}
                        className={`flex min-h-16 items-center text-2xl ${active ? "text-accent" : "text-fg"}`}
                      >
                        <span>
                          {label}
                          <NewBadge href={href} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Bottom of the sheet (mt-auto): X link and the site disclaimer, as in the footer. */}
            <div className="page-col mt-auto flex flex-col items-start gap-4 pt-8 pb-6">
              <Link href="/about" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center text-fg-2 hover:text-fg">
                About
              </Link>
              <FollowOnX />
              <Disclaimer />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
