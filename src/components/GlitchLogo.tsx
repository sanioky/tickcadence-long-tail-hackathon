"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import logo from "@/assets/logo.svg";

const BURST_MS = 400;
const MIN_GAP_MS = 5000;
const MAX_GAP_MS = 9000;

/**
 * Header logo with a short, subtle TV-interference glitch (styles: .glitch in globals.css):
 * once on load, then every 5-9 s at random, and on hover. Disabled completely with prefers-reduced-motion.
 * Two tinted copies of the mark (CSS mask, so no extra request) split off by 1-2 px in sliced bands.
 */
export function GlitchLogo() {
  const ref = useRef<HTMLSpanElement>(null);
  const burst = useRef<() => void>(() => {});

  useEffect(() => {
    const el = ref.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let off: ReturnType<typeof setTimeout> | undefined;
    let next: ReturnType<typeof setTimeout> | undefined;

    burst.current = () => {
      if (!el || reduce.matches || el.dataset.glitch) return;
      el.dataset.glitch = "on";
      off = setTimeout(() => delete el.dataset.glitch, BURST_MS);
    };
    const schedule = () => {
      next = setTimeout(
        () => {
          if (!document.hidden) burst.current();
          schedule();
        },
        MIN_GAP_MS + Math.random() * (MAX_GAP_MS - MIN_GAP_MS),
      );
    };

    burst.current();
    schedule();
    return () => {
      clearTimeout(off);
      clearTimeout(next);
      // Without this, a cleanup mid-burst (React Strict Mode runs effects twice in dev) cancels the timer that removes
      // data-glitch; the flag then stays set and every later burst is skipped as "already running".
      if (el) delete el.dataset.glitch;
    };
  }, []);

  const mask = { "--logo": `url(${logo.src})` } as React.CSSProperties;
  return (
    <span
      ref={ref}
      className="glitch relative shrink-0"
      style={mask}
      onMouseEnter={() => burst.current()}
      aria-hidden="true"
    >
      <Image src={logo} alt="" priority className="glitch-base h-9 w-auto" />
      <span className="glitch-layer glitch-r" />
      <span className="glitch-layer glitch-c" />
    </span>
  );
}
