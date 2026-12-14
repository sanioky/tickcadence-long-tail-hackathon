// Body of the /unlocks pages (all networks and one network): daily value chart + screener table.
import { DataCredit } from "@/components/DataCredit";
import { SectionHeading } from "@/components/Headings";
import { UnlockPressureChart } from "@/components/UnlockPressureChart";
import { UnlocksScreener } from "@/components/UnlocksScreener";
import { pressureByDay, type UnlockRow } from "@/lib/screener";

const CHART_DAYS = 30;

export function UnlocksView({ rows, today, hideNetwork, empty }: { rows: UnlockRow[]; today: string; hideNetwork?: boolean; empty: string }) {
  if (rows.length === 0) return <p className="mt-6 text-fg-2">{empty}</p>;
  return (
    <>
      <section className="mt-6" aria-labelledby="pressure">
        <SectionHeading id="pressure">Unlock value by day, next {CHART_DAYS} days</SectionHeading>
        <UnlockPressureChart days={pressureByDay(rows, today, CHART_DAYS)} />
      </section>
      <section className="mt-8" aria-labelledby="all">
        <SectionHeading id="all">All upcoming unlocks</SectionHeading>
        <UnlocksScreener rows={rows} hideNetwork={hideNetwork} />
        <DataCredit variant="both" className="mt-3" />
      </section>
    </>
  );
}
