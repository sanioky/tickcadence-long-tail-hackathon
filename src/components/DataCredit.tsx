import { ExternalLink } from "./ExternalLink";

/**
 * CoinGecko attribution with the official logos (public/coingecko.svg, public/geckoterminal.svg), per the CoinGecko
 * attribution guide: logo linked to the site, "Data powered by" / "Price data provided by" / "On-chain data powered by"
 * text next to it. The one credit style for the whole site. Both logos are the white variants for dark surfaces.
 *  - "market": market data (unlock values, supply share, volume)
 *  - "price": price series only
 *  - "both": market data plus on-chain data (DEX liquidity)
 */
export function DataCredit({ variant = "market", className = "" }: { variant?: "market" | "price" | "both"; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted ${className}`}>
      <span className="inline-flex items-center gap-2">
        {variant === "price" ? "Price data provided by" : "Data powered by"}
        <ExternalLink href="https://www.coingecko.com/" className="inline-flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/coingecko.svg" alt="CoinGecko" width={1000} height={219} className="h-5 w-auto" />
        </ExternalLink>
      </span>
      {variant === "both" && (
        <span className="inline-flex items-center gap-2">
          On-chain data powered by
          <ExternalLink href="https://www.geckoterminal.com/" className="inline-flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/geckoterminal.svg" alt="GeckoTerminal" width={1002} height={191} className="h-5 w-auto" />
          </ExternalLink>
        </span>
      )}
    </p>
  );
}
