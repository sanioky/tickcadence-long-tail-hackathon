// Social card per event page (and per month page) of /events/[slug], rendered at build time (static export):
// shown when a link to the page is shared on X / Telegram. Overrides the site-wide app/opengraph-image.jpg.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { getBuildNow, getCoinMarket, getEvent, getEventMonths, getEvents } from "@/lib/data";
import { fmtPct, fmtUsd, unlockFacts } from "@/lib/unlock";
import { fmtDay, fmtMonth, fmtUsdM, IMPACT_LABEL, MONTH_RE, TYPE_LABEL, ymdParts } from "@/lib/format";

export const dynamic = "force-static"; // required by output: "export"
export const dynamicParams = false;
export async function generateStaticParams() {
  const months = (await getEventMonths()).map(([m]) => ({ slug: m }));
  const events = (await getEvents()).map((e) => ({ slug: e.slug }));
  return [...months, ...events];
}

export const alt ="TickCadence crypto catalyst calendar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = { bg: "#0b0d10", line: "#344050", fg: "#e7eaee", fg2: "#b3bcc6", muted: "#7d8894", accent: "#5eb0ff", high: "#ff8a5c", warn: "#f2c14e" };

let logo: Promise<string> | undefined;
const logoDataUrl = () =>
  (logo ??= readFile(join(process.cwd(), "src/assets/logo.svg")).then((b) => `data:image/svg+xml;base64,${b.toString("base64")}`));

const pill = (text: string, color: string) => (
  <div style={{ display: "flex", padding: "6px 18px", border: `2px solid ${color}`, borderRadius: 999, color, fontSize: 26, letterSpacing: 2 }}>{text}</div>
);

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let tags: ReactNode[] = [];
  let title: string;
  let lines: string[] = [];

  if (MONTH_RE.test(slug)) {
    const events = (await getEventMonths()).find(([m]) => m === slug)?.[1] ?? [];
    tags = [pill("EVENT ARCHIVE", C.accent)];
    title = `Crypto events in ${fmtMonth(slug)}`;
    lines = [`${events.length} ${events.length === 1 ? "catalyst" : "catalysts"}: unlocks, macro, listings, upgrades`];
  } else {
    const e = await getEvent(slug);
    if (!e) throw new Error(`opengraph-image: unknown event ${slug}`);
    tags = [pill(TYPE_LABEL[e.type].toUpperCase(), C.accent)];
    if (e.impact) tags.push(pill(`${IMPACT_LABEL[e.impact].toUpperCase()} IMPACT`, e.impact === "high" ? C.high : C.fg2));
    if (!e.verified) tags.push(pill("UNCONFIRMED", C.warn));
    title = e.title;
    lines = [`${fmtDay(ymdParts(e.date))}${e.time ? `, ${e.time} UTC` : ""}`];
    let stats: string[];
    if (e.type === "unlock") {
      // Same facts as the page: owner amount + this build's market data (export usdM/supplyPct are not shown)
      const f = unlockFacts(e, await getCoinMarket(e.coingeckoId), await getBuildNow());
      const value = f.valueUsd ?? f.valueBeforeUnlock;
      stats = [f.amount ?? "", value !== undefined ? `~${fmtUsd(value)}` : "", f.circPct !== undefined ? `${fmtPct(f.circPct)} of circ. supply` : ""];
    } else stats = [e.usdM !== undefined ? fmtUsdM(e.usdM) : "", e.supplyPct !== undefined ? `${e.supplyPct}% of supply` : ""];
    stats = stats.filter(Boolean);
    if (stats.length) lines.push(stats.join(" · "));
  }
  const titleSize = title.length > 70 ? 54 : title.length > 40 ? 64 : 76;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "56px 72px",
          color: C.fg,
          backgroundColor: C.bg,
          backgroundImage: "radial-gradient(circle at 85% 0%, rgba(94,176,255,0.22), transparent 55%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img */}
          <img src={await logoDataUrl()} width={46} height={58} alt="" />
          <div style={{ display: "flex", fontSize: 38 }}>
            Tick<span style={{ color: C.accent }}>Cadence</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 14, marginTop: 56 }}>{tags}</div>
        <div style={{ display: "flex", marginTop: 26, fontSize: titleSize, lineHeight: 1.12, letterSpacing: -1 }}>{title}</div>
        {lines.map((l, i) => (
          <div key={i} style={{ display: "flex", marginTop: i ? 10 : 30, fontSize: 38, color: i ? C.fg : C.fg2 }}>
            {l}
          </div>
        ))}
        {/* Bottom ~100 px stays empty: X overlays the page title on the lower-left corner of the card. */}
      </div>
    ),
    size,
  );
}
