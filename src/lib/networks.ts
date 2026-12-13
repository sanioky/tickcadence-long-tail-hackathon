// Display names of CoinGecko asset platform ids (export tokens.<T>.platforms keys); unknown ids are shown prettified.
const PLATFORM_NAMES: Record<string, string> = {
  ethereum: "Ethereum",
  solana: "Solana",
  base: "Base",
  "binance-smart-chain": "BNB Chain",
  "arbitrum-one": "Arbitrum",
  "polygon-pos": "Polygon",
  "optimistic-ethereum": "Optimism",
  avalanche: "Avalanche",
  sui: "Sui",
  "the-open-network": "TON",
  tron: "TRON",
  hyperliquid: "Hyperliquid",
  near: "NEAR",
  aptos: "Aptos",
  starknet: "Starknet",
  zksync: "zkSync",
  linea: "Linea",
  scroll: "Scroll",
  mantle: "Mantle",
  cosmos: "Cosmos",
  cardano: "Cardano",
  stellar: "Stellar",
  algorand: "Algorand",
};

export function platformName(id: string): string {
  return (
    PLATFORM_NAMES[id] ??
    id
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );
}
