// Build-time rows for the /unlocks pages (all networks and one network).
import "server-only";
import { getData } from "./data";
import { unlockRows, networkCounts, type UnlockRow } from "./screener";

/** Own page for Solana always (the hackathon focus), for other networks once they have this many upcoming unlocks. */
const MIN_NETWORK_UNLOCKS = 3;
export const FEATURED_NETWORK = "solana";

export async function getUnlockRows(): Promise<{ rows: UnlockRow[]; today: string }> {
  const { events, tokens, market, buildNow } = await getData();
  return {
    rows: unlockRows(events, (id) => (id ? market?.coins[id] : undefined), (t) => tokens[t], buildNow),
    today: new Date(buildNow).toISOString().slice(0, 10),
  };
}

/** Networks that get their own /unlocks/<network> page. */
export async function getUnlockNetworks() {
  const { rows } = await getUnlockRows();
  const list = networkCounts(rows).filter((n) => n.id === FEATURED_NETWORK || n.count >= MIN_NETWORK_UNLOCKS);
  return list.some((n) => n.id === FEATURED_NETWORK) ? list : [{ id: FEATURED_NETWORK, count: 0 }, ...list];
}
