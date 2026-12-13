"use client";
import { useEffect, useState } from "react";

const GAP = 16;

/**
 * Fixed "back to top" button, bottom right. Fades in after one screen of scrolling; smooth scroll to the top,
 * instant with prefers-reduced-motion. Hidden from tab order and screen readers while invisible.
 * Once the footer scrolls into view the button rides above it, so it never covers the footer's Follow button.
 */
export function ScrollTop() {
  const [visible, setVisible] = useState(false);
  const [bottom, setBottom] = useState(GAP);

  useEffect(() => {
    const footer = document.querySelector("footer");
    const update = () => {
      setVisible(window.scrollY > window.innerHeight);
      const footerTop = footer ? footer.getBoundingClientRect().top : Infinity;
      setBottom(GAP + Math.max(0, window.innerHeight - footerTop));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    // Full-width fixed strip (its 100% is the viewport without the scrollbar). The button sits in the side margin next to the
    // page column, 16 px from the content edge, when the margin is wide enough; otherwise at the screen edge (gutter).
    // Per breakpoint: right = (100% - column) / 2 + gutter - (44 px button + 16 px gap); column and gutter as in page-col (globals.css).
    <div
      className="pointer-events-none fixed inset-x-0 z-30"
      style={{ bottom }}
    >
      <button
        type="button"
        onClick={toTop}
        aria-label="Back to top"
        aria-hidden={!visible || undefined}
        tabIndex={visible ? 0 : -1}
        className={`absolute right-(--gutter) bottom-0 md:right-[max(var(--gutter),calc((100%-48rem)/2-2.25rem))] lg:right-[max(var(--gutter),calc((100%-64rem)/2-1.75rem))] xl:right-[max(var(--gutter),calc((100%-80rem)/2-1.75rem))] flex size-11 items-center justify-center rounded-full border border-line-2 bg-black/40 text-fg backdrop-blur-md backdrop-saturate-150 transition-[opacity,translate] duration-200 hover:border-fg-2 focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none ${
          visible
            ? "pointer-events-auto opacity-100"
            : "translate-y-2 opacity-0"
        }`}
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
        </svg>
      </button>
    </div>
  );
}
