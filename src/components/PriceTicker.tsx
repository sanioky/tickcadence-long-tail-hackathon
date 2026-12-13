"use client";
import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import ada from "@/assets/coins/ada.svg";
import avax from "@/assets/coins/avax.svg";
import bnb from "@/assets/coins/bnb.svg";
import btc from "@/assets/coins/btc.svg";
import doge from "@/assets/coins/doge.svg";
import dot from "@/assets/coins/dot.svg";
import eth from "@/assets/coins/eth.svg";
import hype from "@/assets/coins/hype.svg";
import link from "@/assets/coins/link.svg";
import ltc from "@/assets/coins/ltc.svg";
import sol from "@/assets/coins/sol.svg";
import xrp from "@/assets/coins/xrp.svg";
import zec from "@/assets/coins/zec.svg";

// Live prices from Coinbase Exchange's public WebSocket feed (no key, CORS-free, sends a snapshot right after subscribe).
// The feed pushes dozens of ticks per second, so ticks are buffered and flushed to state once per second.
// Only coins with a Coinbase USD pair (no second feed).
const FEED = "wss://ws-feed.exchange.coinbase.com";
// Display order: roughly by market cap.
const SYMBOLS = [
  "BTC",
  "ETH",
  "XRP",
  "BNB",
  "SOL",
  "DOGE",
  "ADA",
  "HYPE",
  "LINK",
  "ZEC",
  "AVAX",
  "LTC",
  "DOT",
] as const;
// Coin icons: cryptocurrency-icons 0.18.1 (CC0), svg/color, copied into src/assets/coins (root tags normalised to width/height 32).
// HYPE is not in that set: hype.svg is the Hyperliquid mark from @web3icons/core (MIT) on a round background.
const ICONS: Record<(typeof SYMBOLS)[number], StaticImageData> = {
  BTC: btc,
  ETH: eth,
  XRP: xrp,
  BNB: bnb,
  SOL: sol,
  DOGE: doge,
  ADA: ada,
  HYPE: hype,
  LINK: link,
  ZEC: zec,
  AVAX: avax,
  LTC: ltc,
  DOT: dot,
};
const FLUSH_MS = 1000;
const RECONNECT_MS = 5000;

/** `dir` is the direction of the last price change between two flushes; it keeps its value while the price stands still. */
/** `dec` and `len` (decimals, formatted length) are fixed at the first quote so the card width stays put afterwards. */
type Quote = { price: number; dir?: "up" | "down"; dec: number; len: number };

/** Fixed number of decimals per price magnitude, so a price never changes length on a tick (no layout jumps). */
function decimals(p: number) {
  return p >= 1000 ? 2 : p >= 1 ? 3 : 5;
}

function fmtPrice(p: number, d: number) {
  return p.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

function useQuotes() {
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});

  useEffect(() => {
    let ws: WebSocket | undefined;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let pending: Record<string, number> = {};

    const connect = () => {
      ws = new WebSocket(FEED);
      ws.onopen = () =>
        ws?.send(
          JSON.stringify({
            type: "subscribe",
            product_ids: SYMBOLS.map((s) => `${s}-USD`),
            channels: ["ticker"],
          }),
        );
      ws.onmessage = (m) => {
        const d = JSON.parse(m.data);
        if (d.type !== "ticker") return;
        const price = Number(d.price);
        if (price > 0)
          pending[String(d.product_id).replace("-USD", "")] = price;
      };
      ws.onclose = () => {
        if (!stopped) reconnect = setTimeout(connect, RECONNECT_MS);
      };
    };

    // No live connection while the tab is hidden: phones keep tabs open for days.
    const onVisibility = () => {
      if (document.hidden) {
        stopped = true;
        clearTimeout(reconnect);
        ws?.close();
      } else if (stopped) {
        stopped = false;
        connect();
      }
    };

    const flush = setInterval(() => {
      if (Object.keys(pending).length === 0) return;
      const batch = pending;
      pending = {};
      setQuotes((q) => {
        const next = { ...q };
        for (const [s, price] of Object.entries(batch)) {
          const prev = q[s];
          if (!prev) {
            const dec = decimals(price);
            next[s] = { price, dec, len: fmtPrice(price, dec).length };
            continue;
          }
          const dir =
            price === prev.price
              ? prev.dir
              : price > prev.price
                ? "up"
                : "down";
          next[s] = { ...prev, price, dir };
        }
        return next;
      });
    }, FLUSH_MS);

    if (!document.hidden) connect();
    else stopped = true;
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      clearInterval(flush);
      clearTimeout(reconnect);
      document.removeEventListener("visibilitychange", onVisibility);
      ws?.close();
    };
  }, []);

  return quotes;
}

function Items({
  quotes,
  hidden,
}: {
  quotes: Record<string, Quote>;
  hidden?: boolean;
}) {
  return (
    <ul
      className="flex shrink-0 items-center"
      aria-hidden={hidden || undefined}
    >
      {SYMBOLS.map((s) => {
        const q = quotes[s];
        // Symbols without a price yet are not shown (the snapshot for all of them arrives in one flush).
        if (!q) return null;
        const color =
          q.dir === "up"
            ? "text-up"
            : q.dir === "down"
              ? "text-down"
              : "text-fg-2";
        const text = fmtPrice(q.price, q.dec);
        return (
          // Card: icon left; symbol with the price under it on the right.
          <li
            key={s}
            className="flex items-center gap-2.5 px-4 whitespace-nowrap tabular-nums"
          >
            <Image
              src={ICONS[s]}
              alt=""
              width={28}
              height={28}
              className="size-7 shrink-0"
            />
            <span className="flex flex-col leading-tight text-xs">
              <span className="font-medium text-fg">${s}</span>
              {/* min-width (price length in ch + arrow slot) holds the card width if the integer part gains a digit (e.g. 99.999 → 100.001);
                  the arrow follows the price directly, spare space stays at the end of the card. */}
              <span
                className={`flex items-baseline gap-1 ${color}`}
                style={{ minWidth: `calc(${q.len}ch + 1.25em)` }}
              >
                <span>{text}</span>
                {/* Arrow slot is always reserved, so the first tick does not shift the card. */}
                <span
                  aria-hidden="true"
                  className="inline-block w-[1em] text-center"
                >
                  {q.dir === "up" ? "▲" : q.dir === "down" ? "▼" : ""}
                </span>
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Seconds the track needs to slide by one copy of the list (sets the speed; scaled by the number of copies). */
const LOOP_S = 60;

/**
 * How many copies of the list make one half of the track at least as wide as the viewport.
 * The track is two such halves sliding by -50%: if one half were narrower than the screen,
 * the end of the second half would come into view and leave an empty gap before the loop restarts (wide screens).
 */
function useCopies(track: React.RefObject<HTMLDivElement | null>, quotes: Record<string, Quote>) {
  const [copies, setCopies] = useState(1);
  // The list width grows as quotes arrive (symbols without a price are not rendered), so re-measure on new symbols.
  const shown = Object.keys(quotes).length;
  useEffect(() => {
    const measure = () => {
      const list = track.current?.firstElementChild as HTMLElement | null;
      const w = list?.offsetWidth ?? 0;
      if (w > 0) setCopies(Math.max(1, Math.ceil(window.innerWidth / w)));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [track, shown]);
  return copies;
}

/** Full-width scrolling strip of spot prices (USD), coloured by the last tick. Pauses on hover; static and swipeable with reduced motion. */
export function PriceTicker() {
  const quotes = useQuotes();
  const track = useRef<HTMLDivElement>(null);
  const copies = useCopies(track, quotes);
  return (
    // Fixed height: the strip is rendered empty until the first prices arrive, without a vertical jump.
    <section
      aria-label="Crypto prices, USD. Source: Coinbase"
      className="ticker mt-3 h-10"
    >
      <div ref={track} className="ticker-track flex h-full w-max items-center" style={{ animationDuration: `${LOOP_S * copies}s` }}>
        {/* Two halves of `copies` lists each; only the first list is exposed to screen readers. */}
        {Array.from({ length: copies * 2 }, (_, i) => (
          <Items key={i} quotes={quotes} hidden={i > 0} />
        ))}
      </div>
    </section>
  );
}
