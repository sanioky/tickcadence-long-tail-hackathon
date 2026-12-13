"use client";
import { useEffect, useId, useRef, useState } from "react";

/**
 * "i" icon with an explanation popup: opens on hover, keyboard focus or tap (touch has no hover), closes on Escape or a tap elsewhere.
 * The popup is positioned against the nearest `relative` ancestor (the label cell), so it stays inside the screen on phones.
 * `fixed`: for places inside a scrolling/clipping box (table headers): the popup is placed against the screen under the icon
 * and closes on scroll.
 */
export function InfoTip({ label, children, fixed = false }: { label: string; children: string; fixed?: boolean }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const place = () => {
    const r = root.current?.getBoundingClientRect();
    if (!r) return;
    const w = Math.min(256, window.innerWidth - 32);
    setPos({ top: r.bottom, left: Math.max(16, Math.min(r.left, window.innerWidth - w - 16)) });
  };
  const shown = open || hover;
  const root = useRef<HTMLSpanElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!fixed || !shown) return;
    const close = () => {
      setOpen(false);
      setHover(false);
    };
    window.addEventListener("scroll", close, true);
    return () => window.removeEventListener("scroll", close, true);
  }, [fixed, shown]);

  return (
    <span
      ref={root}
      className="group/tip ml-1.5 inline-block align-middle"
      {...(fixed && {
        onMouseEnter: () => (place(), setHover(true)),
        onMouseLeave: () => setHover(false),
        onFocus: () => (place(), setHover(true)),
        onBlur: () => setHover(false),
      })}
    >
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => (place(), setOpen((o) => !o))}
        className="-m-1 inline-flex size-6 items-center justify-center rounded-full text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="8" cy="8" r="6.25" />
          <path d="M8 7.25v3.5" />
          <circle cx="8" cy="5" r="0.5" fill="currentColor" stroke="none" />
        </svg>
      </button>
      {/* pt-1 bridges the gap to the icon so the popup stays open while the pointer moves onto it. */}
      <span
        id={id}
        role="tooltip"
        style={fixed && pos ? { top: pos.top, left: pos.left } : undefined}
        className={`z-20 w-64 max-w-[calc(100vw-2rem)] pt-1 ${fixed ? "fixed" : "absolute top-full left-0"} ${
          fixed ? (shown ? "block" : "hidden") : open ? "block" : "hidden group-hover/tip:block group-focus-within/tip:block"
        }`}
      >
        <span className="block rounded-lg border border-line-2 bg-surface-2 px-3 py-2 text-left text-xs leading-relaxed font-normal text-fg shadow-lg">{children}</span>
      </span>
    </span>
  );
}
