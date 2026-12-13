"use client";
import { useNow } from "@/lib/client-hooks";
import { fmtCountdown } from "@/lib/format";

/** "In 4d 03h 12m 05s" until `target`, "Today" until `end`, then "Passed". */
export function Countdown({ target, end, buildNow }: { target: number; end: number; buildNow: number }) {
  const now = useNow(buildNow);
  const text = now < target ? `In ${fmtCountdown(target - now)}` : now < end ? "Today" : "Passed";
  return (
    <span className="font-mono tabular-nums" suppressHydrationWarning>
      {text}
    </span>
  );
}
