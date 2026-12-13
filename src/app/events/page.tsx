import type { Metadata } from "next";
import { PageTitle } from "@/components/Headings";
import { MonthList } from "@/components/MonthList";
import { BackLink } from "@/components/PageNav";
import { getBuildNow, getEventMonths } from "@/lib/data";
import { fmtMonth, plural } from "@/lib/format";
import { BASE_OPEN_GRAPH } from "@/lib/seo";

const title = "Crypto event archive";
const description = "Token unlocks, US macro releases (CPI, FOMC, NFP), listings and upgrades by month. Past and upcoming crypto catalysts.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/events" },
  openGraph: { ...BASE_OPEN_GRAPH, title, description, url: "/events" },
};

export default async function EventsIndex() {
  const months = await getEventMonths();
  const current = new Date(await getBuildNow()).toISOString().slice(0, 7);
  const years = [...new Set(months.map(([m]) => m.slice(0, 4)))];

  return (
    <div>
      <BackLink href="/">Home</BackLink>
      <PageTitle>{title}</PageTitle>
      <p className="mt-2 text-fg-2">Crypto catalysts by month: token unlocks, US macro releases, listings and network upgrades. Dates are in UTC.</p>

      {months.length === 0 ? (
        <p className="mt-6 text-fg-2">No events yet.</p>
      ) : (
        years.map((y) => (
          <section key={y} className="mt-6" aria-labelledby={`y${y}`}>
            <h2 id={`y${y}`} className="text-sm font-medium text-fg-2">
              {y}
            </h2>
            <MonthList
              className="mt-1"
              rows={months
                .filter(([m]) => m.startsWith(y))
                .map(([m, list]) => ({
                  href: `/events/${m}`,
                  label: fmtMonth(m),
                  note: m === current && <span className="ml-2 text-sm text-accent">This month</span>,
                  count: plural(list.length, "event"),
                }))}
            />
          </section>
        ))
      )}
    </div>
  );
}
