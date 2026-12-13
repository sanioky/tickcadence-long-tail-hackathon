"use client";
// Price around an unlock: hand-written SVG (no chart library). The line is rendered into the static HTML at build time;
// the browser only adds the crosshair + tooltip (pointer, touch and arrow keys). Times are UTC, like the rest of the page.
// Line color: green when the last price is above the first one, red otherwise (the whole window, not the unlock).
import { useState } from "react";
import { fmtTime, utcParts } from "@/lib/format";
import { fmtChange, fmtPrice } from "@/lib/unlock";

const MON = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const dayLabel = (ms: number) => {
  const p = utcParts(new Date(ms));
  return `${p.d} ${MON[p.m]}`;
};

const W = 1000; // viewBox width; the SVG stretches to the plot (non-scaling strokes)
const H = 300;

/** ~8 round price levels (~24 px apart at the smallest height) inside [lo, hi]: steps of 1, 2, 2.5 or 5 × 10^n. */
function niceTicks(lo: number, hi: number): number[] {
  const raw = (hi - lo) / 8;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step)
    out.push(Number(v.toPrecision(10)));
  return out;
}

export function PriceChart({
  points,
  unlockAt,
  refPrice,
  ticker,
}: {
  points: [number, number][]; // [unix seconds, USD]
  unlockAt: number; // ms
  refPrice?: number; // price at the unlock (past unlocks): baseline and tooltip %
  ticker: string;
}) {
  const [idx, setIdx] = useState<number | null>(null);

  // X range = the data (no empty space at the right while the window is open); an upcoming unlock stays in view
  const lastPt = points[points.length - 1];
  const from = points[0][0] * 1000;
  const to = Math.max(lastPt[0] * 1000, unlockAt + 86400_000);
  // Date labels: the unlock date always, then the ends and the midpoints on each side, skipping any too close to a kept
  // one (5 when the unlock is in the middle; fewer while an upcoming unlock sits at the right edge)
  const frac = (ms: number) => (ms - from) / (to - from);
  const mid = (a: number, b: number) => a + (b - a) / 2;
  const dateTicks: number[] = [];
  for (const t of [unlockAt, from, to, mid(from, unlockAt), mid(unlockAt, to)])
    if (dateTicks.every((k) => Math.abs(frac(k) - frac(t)) >= 0.18))
      dateTicks.push(t);
  dateTicks.sort((a, b) => a - b);

  const prices = points.map((p) => p[1]);
  const lo0 = Math.min(...prices, refPrice ?? Infinity);
  const hi0 = Math.max(...prices, refPrice ?? -Infinity);
  const pad = (hi0 - lo0) * 0.08 || hi0 * 0.01;
  const lo = lo0 - pad;
  const hi = hi0 + pad;
  const x = (ms: number) => ((ms - from) / (to - from)) * W;
  const y = (p: number) => H - ((p - lo) / (hi - lo)) * H;
  const xPct = (ms: number) => `${((ms - from) / (to - from)) * 100}%`;
  const yFrac = (p: number) => 1 - (p - lo) / (hi - lo);

  const line = points
    .map(
      (p, i) =>
        `${i ? "L" : "M"}${x(p[0] * 1000).toFixed(1)},${y(p[1]).toFixed(1)}`,
    )
    .join("");
  const area = `${line}L${x(lastPt[0] * 1000).toFixed(1)},${H}L${x(points[0][0] * 1000).toFixed(1)},${H}Z`;
  const ux = x(unlockAt);
  const up = lastPt[1] >= points[0][1];
  const color = up ? "var(--up)" : "var(--down)";
  const ticks = niceTicks(lo, hi);
  const pMin = Math.min(...prices);
  const pMax = Math.max(...prices);
  const near = (a: number, b: number) =>
    Math.abs(yFrac(a) - yFrac(b)) * 192 <= 15; // labels would overlap (192 px = smallest height)
  const tags: [number, string][] = [
    [pMax, "var(--up)"],
    [pMin, "var(--down)"],
  ];
  // Price at the unlock: neutral gray like the unlock marker; left out when it would cover the high or low tag
  if (refPrice !== undefined && !near(refPrice, pMax) && !near(refPrice, pMin))
    tags.push([refPrice, "var(--fg-2)"]);

  const nearest = (ms: number) => {
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(p[0] * 1000 - ms) < Math.abs(points[best][0] * 1000 - ms))
        best = i;
    });
    return best;
  };
  const onPointer = (ev: React.PointerEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    setIdx(nearest(from + ((ev.clientX - r.left) / r.width) * (to - from)));
  };
  const onKey = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    const step = ev.shiftKey ? 6 : 1; // shift: a day
    if (ev.key === "ArrowLeft")
      setIdx((i) => Math.max(0, (i ?? points.length - 1) - step));
    else if (ev.key === "ArrowRight")
      setIdx((i) =>
        Math.min(points.length - 1, (i ?? points.length - 1) + step),
      );
    else if (ev.key === "Escape") setIdx(null);
    else return;
    ev.preventDefault();
  };

  const hover = idx !== null ? points[idx] : undefined;
  const hoverMs = hover ? hover[0] * 1000 : 0;
  const hoverLeft = hover ? (hoverMs - from) / (to - from) : 0;

  return (
    <figure className="mt-2 rounded-lg border border-line bg-surface py-3 pl-3">
      <div className="flex h-48 sm:h-60">
        <div
          className="relative min-w-0 flex-1 cursor-crosshair touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-accent"
          role="img"
          aria-label={`$${ticker} price from ${dayLabel(from)} to ${dayLabel(lastPt[0] * 1000)}: ${fmtPrice(points[0][1])} to ${fmtPrice(lastPt[1])} (${fmtChange((lastPt[1] / points[0][1] - 1) * 100)}), unlock on ${dayLabel(unlockAt)}. Use arrow keys to read values.`}
          tabIndex={0}
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={(ev) => ev.pointerType === "mouse" && setIdx(null)}
          onBlur={() => setIdx(null)}
          onKeyDown={onKey}
        >
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            aria-hidden="true"
          >
            <rect
              x={ux}
              y={0}
              width={Math.max(0, W - ux)}
              height={H}
              fill="var(--surface-2)"
              opacity={0.6}
            />
            {ticks.map((t) => (
              <line
                key={t}
                x1={0}
                x2={W}
                y1={y(t)}
                y2={y(t)}
                stroke="var(--line)"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {/* Dashed levels of the tags: high, low, price at the unlock */}
            {[
              ...tags,
              ...(refPrice !== undefined && !tags.some(([p]) => p === refPrice)
                ? [[refPrice, "var(--fg-2)"] as [number, string]]
                : []),
            ].map(([p, c]) => (
              <line
                key={c}
                x1={0}
                x2={W}
                y1={y(p)}
                y2={y(p)}
                stroke={c}
                strokeWidth={1}
                strokeDasharray="4 4"
                opacity={0.7}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <line
              x1={ux}
              x2={ux}
              y1={0}
              y2={H}
              stroke="var(--fg-2)"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
            <path d={area} fill={color} opacity={0.1} />
            <path
              d={line}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Labels and dots in HTML: SVG text and circles would stretch with the viewBox */}
          <span
            className={`pointer-events-none absolute top-0 text-[11px] font-medium text-fg-2 ${ux / W > 0.85 ? "-ml-1.5 -translate-x-full" : "ml-1.5"}`}
            style={{ left: `${(ux / W) * 100}%` }}
          >
            Unlock
          </span>

          {hover && (
            <>
              <div
                className="pointer-events-none absolute inset-y-0 w-px bg-fg-2"
                style={{ left: `${hoverLeft * 100}%` }}
              />
              <div
                className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
                style={{
                  left: `${hoverLeft * 100}%`,
                  top: `${yFrac(hover[1]) * 100}%`,
                  background: color,
                }}
              />
              <div
                className="pointer-events-none absolute top-5 z-10 whitespace-nowrap rounded-md border border-line bg-bg px-2.5 py-1.5 text-xs shadow-lg"
                style={
                  hoverLeft < 0.55
                    ? { left: `calc(${hoverLeft * 100}% + 10px)` }
                    : { right: `calc(${(1 - hoverLeft) * 100}% + 10px)` }
                }
              >
                <div className="font-mono text-sm font-semibold tabular-nums text-fg">
                  {fmtPrice(hover[1])}
                </div>
                {refPrice !== undefined && hover[0] * 1000 !== unlockAt && (
                  <div
                    className={`font-mono tabular-nums ${hover[1] >= refPrice ? "text-up" : "text-down"}`}
                  >
                    {fmtChange((hover[1] / refPrice - 1) * 100)} vs unlock
                  </div>
                )}
                <div className="text-muted">
                  {dayLabel(hoverMs)}, {fmtTime(utcParts(new Date(hoverMs)))}{" "}
                  UTC
                </div>
              </div>
            </>
          )}
        </div>

        {/* Price scale on the right; tags: the window's high (green), low (red), price at the unlock (gray); levels too close to a tag are hidden */}
        <div
          className="relative w-19 shrink-0 font-mono text-[11px] tabular-nums"
          aria-hidden="true"
        >
          {ticks
            .filter(
              (t) =>
                tags.every(([p]) => !near(t, p)) &&
                yFrac(t) > 0.03 &&
                yFrac(t) < 0.97,
            )
            .map((t) => (
              <span
                key={t}
                className="absolute left-1.5 -translate-y-1/2 text-muted"
                style={{ top: `${yFrac(t) * 100}%` }}
              >
                {fmtPrice(t)}
              </span>
            ))}
          {tags.map(([p, bg]) => (
            <span
              key={bg}
              className="absolute left-1 -translate-y-1/2 rounded px-1 py-px font-semibold text-bg"
              style={{ top: `${yFrac(p) * 100}%`, background: bg }}
            >
              {fmtPrice(p)}
            </span>
          ))}
        </div>
      </div>
      <div className="relative mr-19 mt-1.5 h-4 text-[11px] text-muted">
        {dateTicks.map((t) => (
          <span
            key={t}
            className={`absolute whitespace-nowrap ${frac(t) < 0.08 ? "" : frac(t) > 0.92 ? "-translate-x-full" : "-translate-x-1/2"} ${t === unlockAt ? "font-medium text-fg-2" : ""}`}
            style={{ left: xPct(t) }}
          >
            {dayLabel(t)}
          </span>
        ))}
      </div>
    </figure>
  );
}
