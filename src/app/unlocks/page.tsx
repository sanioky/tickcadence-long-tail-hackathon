import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/Headings";
import { JsonLd } from "@/components/JsonLd";
import { BackLink } from "@/components/PageNav";
import { UnlocksView } from "@/components/UnlocksView";
import { platformName } from "@/lib/networks";
import { BASE_OPEN_GRAPH, breadcrumbs } from "@/lib/seo";
import { getUnlockNetworks, getUnlockRows } from "@/lib/unlock-rows";

const title = "Upcoming token unlocks";
const description = "Upcoming crypto token unlocks ranked by value, share of circulating supply, trading volume and DEX liquidity. Sort and filter by impact.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/unlocks" },
  openGraph: { ...BASE_OPEN_GRAPH, title, description, url: "/unlocks" },
};

export default async function UnlocksPage() {
  const [{ rows, today }, networks] = await Promise.all([getUnlockRows(), getUnlockNetworks()]);

  return (
    <div>
      <JsonLd data={breadcrumbs([["Home", "/"], ["Unlocks", "/unlocks"]])} />
      <BackLink href="/">Home</BackLink>
      <PageTitle>{title}</PageTitle>
      <p className="mt-2 text-fg-2">
        How big is each unlock compared with what the market can absorb: its value, its share of the circulating supply, the 24h trading volume and the
        liquidity of DEX pools. Values use current prices.
      </p>
      <nav aria-label="Unlocks by network" className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
        <span className="text-muted">By network:</span>
        {networks.map((n) => (
          <Link key={n.id} href={`/unlocks/${n.id}`} className="inline-flex min-h-8 items-center text-accent hover:underline">
            {platformName(n.id)}
          </Link>
        ))}
      </nav>

      <UnlocksView rows={rows} today={today} empty="No upcoming unlocks yet." />
    </div>
  );
}
