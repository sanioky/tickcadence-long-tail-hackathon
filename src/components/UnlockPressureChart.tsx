"use client";
// Value of the unlocks of each day (USD, build prices), stacked by impact. Plain HTML/CSS bars (crisp text, any width), no chart
// library. The whole column is the hover target (full plot height), so small unlocks are easy to hit; tooltip like the price chart
// (pointer, touch and arrow keys). One huge day would flatten the rest, so the axis is capped at the second-highest day when the top
// one is > 2.5× higher (its bar is clipped; the tooltip has the exact value). The table below is the accessible view of the same data.
import { useState } from "react";
import { fmtDay, IMPACT_LABEL, ymdParts } from "@/lib/format";
import { dayTotal, type PressureDay } from "@/lib/screener";
import { CoinGeckoLink } from "./ExternalLink";
import { fmtUsd } from "@/lib/unlock";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDay = (ymd: string) => {
  const p = ymdParts(ymd);
  return `${p.d} ${MON[p.m]}`;
};

/** Round an axis maximum up to 1, 2, 2.5 or 5 × 10^n. */
function niceMax(v: number): number {
  const mag = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= v) ?? 10 * mag;
}

const SEGMENTS = [
  { key: "high", label: "High impact", cls: "bg-high" },
  { key: "medium", label: "Medium impact", cls: "bg-accent" },
  { key: "low", label: "Low impact", cls: "bg-muted" },
] as const;
const DOT = { high: "bg-high", medium: "bg-accent", low: "bg-muted" } as const;
const MAX_LINES = 6;

export function UnlockPressureChart({ days }: { days: PressureDay[] }) {
  const [idx, setIdx] = useState<number | null>(null);
  const totals = days.map(dayTotal);
  const sorted = [...totals].sort((a, b) => b - a);
  if (!sorted[0]) return null;
  const capped = sorted[1] > 0 && sorted[0] > sorted[1] * 2.5;
  const yMax = niceMax(capped ? sorted[1] * 1.1 : sorted[0]);
  const ticks = days.map((d, i) => ({ d, i })).filter(({ i }) => i % (days.length > 40 ? 14 : 7) === 0);

  const onPointer = (ev: React.PointerEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    setIdx(Math.min(days.length - 1, Math.max(0, Math.floor(((ev.clientX - r.left) / r.width) * days.length))));
  };
  const onKey = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    const step = ev.shiftKey ? 7 : 1; // shift: a week
    if (ev.key === "ArrowLeft") setIdx((i) => Math.max(0, (i ?? 0) - step));
    else if (ev.key === "ArrowRight") setIdx((i) => Math.min(days.length - 1, (i ?? -1) + step));
    else if (ev.key === "Escape") setIdx(null);
    else return;
    ev.preventDefault();
  };

  const hover = idx !== null ? days[idx] : undefined;
  const hoverCenter = idx !== null ? (idx + 0.5) / days.length : 0;

  return (
    <figure className="mt-3">
      <div className="relative ml-11 mr-1">
        <span className="absolute -left-11 top-0 w-10 -translate-y-1/2 text-right font-mono text-xs tabular-nums text-muted">{fmtUsd(yMax)}</span>
        <span className="absolute -left-11 top-1/2 w-10 -translate-y-1/2 text-right font-mono text-xs tabular-nums text-muted">{fmtUsd(yMax / 2)}</span>
        <div className="absolute inset-x-0 top-0 border-t border-line" />
        <div className="absolute inset-x-0 top-1/2 border-t border-line" />
        <div
          className="relative flex h-44 cursor-crosshair touch-pan-y select-none items-end border-b border-line-2 outline-none focus-visible:ring-2 focus-visible:ring-accent"
          role="img"
          aria-label={`Bar chart: value of token unlocks per day, next ${days.length} days, by impact. Use arrow keys to read days. The table below has the same data.`}
          tabIndex={0}
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={(ev) => ev.pointerType === "mouse" && setIdx(null)}
          onBlur={() => setIdx(null)}
          onKeyDown={onKey}
        >
          {days.map((d, i) => {
            const total = totals[i];
            const k = total > yMax ? yMax / total : 1;
            return (
              // each column is the full plot height: its whole area reacts to the pointer; the highlight band marks the hovered day
              <div key={d.date} className={`flex h-full flex-1 flex-col justify-end gap-0.5 px-px ${i === idx ? "bg-surface-2" : ""}`}>
                {SEGMENTS.map((s) =>
                  d[s.key] > 0 ? <div key={s.key} className={`${s.cls} min-h-0.5 rounded-t-[2px]`} style={{ height: `${(d[s.key] / yMax) * 100 * k}%` }} /> : null,
                )}
              </div>
            );
          })}

          {hover && (
            <div
              className="pointer-events-none absolute top-1 z-10 whitespace-nowrap rounded-md border border-line bg-bg px-2.5 py-1.5 text-xs shadow-lg"
              style={hoverCenter < 0.55 ? { left: `calc(${hoverCenter * 100}% + 12px)` } : { right: `calc(${(1 - hoverCenter) * 100}% + 12px)` }}
            >
              <div className="text-muted">{fmtDay(ymdParts(hover.date))}</div>
              {hover.items.length === 0 ? (
                <div className="text-fg-2">No unlocks</div>
              ) : (
                <>
                  <div className="font-mono text-sm font-semibold tabular-nums text-fg">{fmtUsd(dayTotal(hover))}</div>
                  <ul className="mt-1 space-y-0.5">
                    {hover.items.slice(0, MAX_LINES).map((it) => (
                      <li key={it.ticker} className="flex items-center gap-1.5">
                        <span className={`${DOT[it.impact]} size-2 rounded-sm`} aria-hidden />
                        <span className="font-mono text-accent">${it.ticker}</span>
                        <span className="ml-auto pl-3 font-mono tabular-nums text-fg-2">{fmtUsd(it.valueUsd)}</span>
                        <span className="sr-only">{IMPACT_LABEL[it.impact]} impact</span>
                      </li>
                    ))}
                  </ul>
                  {hover.items.length > MAX_LINES && <div className="mt-1 text-muted">+{hover.items.length - MAX_LINES} more</div>}
                </>
              )}
            </div>
          )}
        </div>
        <div className="relative mt-1 h-5 text-xs text-muted">
          {ticks.map(({ d, i }) => (
            <span key={d.date} className="absolute whitespace-nowrap" style={{ left: `${(i / days.length) * 100}%` }}>
              {shortDay(d.date)}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 space-y-1.5 text-sm text-fg-2">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {SEGMENTS.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className={`${s.cls} size-2.5 rounded-sm`} aria-hidden />
              {s.label}
            </li>
          ))}
        </ul>
        <p className="text-muted">
          Total value of the tokens unlocking each day, at current prices. Powered by <CoinGeckoLink />.
        </p>
      </figcaption>
    </figure>
  );
}
