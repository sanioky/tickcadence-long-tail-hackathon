// /unlocks/solana, /unlocks/ethereum…: the same chart and screener for the tokens that live on one network.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/Headings";
import { JsonLd } from "@/components/JsonLd";
import { BackLink } from "@/components/PageNav";
import { UnlocksView } from "@/components/UnlocksView";
import { platformName } from "@/lib/networks";
import { plural } from "@/lib/format";
import { BASE_OPEN_GRAPH, breadcrumbs } from "@/lib/seo";
import { getUnlockNetworks, getUnlockRows } from "@/lib/unlock-rows";

export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getUnlockNetworks()).map((n) => ({ network: n.id }));
}

async function load(network: string) {
  const networks = await getUnlockNetworks();
  if (!networks.some((n) => n.id === network)) return undefined;
  const { rows, today } = await getUnlockRows();
  return { name: platformName(network), rows: rows.filter((r) => r.platforms.includes(network)), today, others: networks.filter((n) => n.id !== network) };
}

export async function generateMetadata({ params }: PageProps<"/unlocks/[network]">): Promise<Metadata> {
  const network = (await params).network;
  const d = await load(network);
  if (!d) return {};
  const title = `${d.name} token unlocks`;
  const description = `${d.rows.length > 0 ? `${d.rows.length} upcoming` : "Upcoming"} ${d.name} token unlocks ranked by value, share of circulating supply, trading volume and DEX liquidity.`;
  return { title, description, alternates: { canonical: `/unlocks/${network}` }, openGraph: { ...BASE_OPEN_GRAPH, title, description, url: `/unlocks/${network}` } };
}

export default async function UnlocksNetworkPage({ params }: PageProps<"/unlocks/[network]">) {
  const network = (await params).network;
  const d = await load(network);
  if (!d) notFound();
  const { name, rows, today, others } = d;

  return (
    <div>
      <JsonLd data={breadcrumbs([["Home", "/"], ["Unlocks", "/unlocks"], [name, `/unlocks/${network}`]])} />
      <BackLink href="/unlocks">All unlocks</BackLink>
      <PageTitle>{name} token unlocks</PageTitle>
      <p className="mt-2 text-fg-2">
        {rows.length > 0 ? `${plural(rows.length, "upcoming unlock")} of tokens that live on ${name}` : `No upcoming unlocks of ${name} tokens yet`}, sized
        against the circulating supply, the 24h trading volume and the liquidity of DEX pools. Values use current prices.
      </p>

      <UnlocksView rows={rows} today={today} hideNetwork empty={`No upcoming ${name} unlocks yet.`} />

      {others.length > 0 && (
        <nav aria-label="Other networks" className="mt-8 flex flex-wrap items-center gap-x-4 text-sm">
          <span className="text-muted">Other networks:</span>
          {others.map((n) => (
            <Link key={n.id} href={`/unlocks/${n.id}`} className="inline-flex min-h-8 items-center text-accent hover:underline">
              {platformName(n.id)}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
