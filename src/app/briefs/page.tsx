import type { Metadata } from "next";
import { BriefCard } from "@/components/BriefCard";
import { PageTitle } from "@/components/Headings";
import { MonthList } from "@/components/MonthList";
import { BackLink } from "@/components/PageNav";
import { getBriefMonths, getBriefs } from "@/lib/data";
import { fmtMonth, plural } from "@/lib/format";
import { BASE_OPEN_GRAPH } from "@/lib/seo";

const LATEST = 10;
const title = "Crypto market briefs";
const description = "Daily crypto market briefs, morning and evening: institutional flows, regulation, security incidents, macro, on-chain and exchange news.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/briefs" },
  openGraph: { ...BASE_OPEN_GRAPH, title, description, url: "/briefs" },
};

export default async function BriefsIndex() {
  const latest = (await getBriefs()).slice(0, LATEST);
  const months = await getBriefMonths();

  return (
    <div>
      <BackLink href="/">Home</BackLink>
      <PageTitle>{title}</PageTitle>
      <p className="mt-2 text-fg-2">Two briefs a day, morning and evening: the main crypto market news and why it matters.</p>

      {latest.length === 0 ? (
        <p className="mt-6 text-fg-2">No briefs yet.</p>
      ) : (
        <section className="mt-6" aria-labelledby="latest">
          <h2 id="latest" className="text-lg font-semibold">
            Latest
          </h2>
          <ul className="mt-3 space-y-3">
            {latest.map((b) => (
              <li key={b.slug}>
                <BriefCard brief={b} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {months.length > 0 && (
        <section className="mt-8" aria-labelledby="archive">
          <h2 id="archive" className="text-lg font-semibold">
            Archive by month
          </h2>
          <MonthList
            className="mt-2"
            rows={months.map(([m, list]) => ({ href: `/briefs/${m}`, label: fmtMonth(m), count: plural(list.length, "brief") }))}
          />
        </section>
      )}
    </div>
  );
}
