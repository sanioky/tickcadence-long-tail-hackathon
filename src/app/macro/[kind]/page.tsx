// /macro/fomc, /macro/cpi, /macro/nfp: full schedule of one US macro release series + reference text.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardList } from "@/components/CardList";
import { ExternalLink } from "@/components/ExternalLink";
import { PageTitle, SectionHeading } from "@/components/Headings";
import { JsonLd } from "@/components/JsonLd";
import { NextCatalyst } from "@/components/NextCatalyst";
import { LocalTime } from "@/components/LocalTime";
import { BackLink } from "@/components/PageNav";
import { getBriefs, getBuildNow } from "@/lib/data";
import { eventEnd, eventInstant, fmtDay, ymdParts } from "@/lib/format";
import { MACRO, MACRO_KINDS, fmtEt, getMacroEvents, hasDotPlot, isMacroKind, nextSentence, seriesTitle, yearRange, type MacroKind } from "@/lib/macro";
import type { Brief, CalEvent } from "@/lib/schema";
import { BASE_OPEN_GRAPH, breadcrumbs } from "@/lib/seo";

export const dynamicParams = false;

const BADGE = "ml-2 inline-flex items-center rounded px-1.5 py-0.5 align-middle text-xs leading-4 font-medium whitespace-nowrap";
export const generateStaticParams = () => MACRO_KINDS.map((kind) => ({ kind }));

async function load(kind: string) {
  if (!isMacroKind(kind)) return undefined;
  const events = await getMacroEvents(kind);
  return { info: MACRO[kind], events, years: yearRange(events), buildNow: await getBuildNow() };
}

export async function generateMetadata({ params }: PageProps<"/macro/[kind]">): Promise<Metadata> {
  const kind = (await params).kind;
  const d = await load(kind);
  if (!d) return {};
  const next = d.events.find((e) => eventEnd(e) > d.buildNow);
  const title = seriesTitle(kind as MacroKind, next, d.years);
  const description = next ? `${nextSentence(kind as MacroKind, next)} ${d.info.lead}` : d.info.lead;
  return {
    title,
    description,
    alternates: { canonical: `/macro/${kind}` },
    openGraph: { ...BASE_OPEN_GRAPH, title, description, url: `/macro/${kind}` },
  };
}

/** Briefs published within 24 h after a release: the market's reaction. */
const reactionBriefs = (briefs: Brief[], e: CalEvent) => {
  const t = eventInstant(e).getTime();
  return briefs.filter((b) => {
    const at = Date.parse(b.at);
    return at > t && at - t < 86_400_000;
  });
};

export default async function MacroKindPage({ params }: PageProps<"/macro/[kind]">) {
  const kind = (await params).kind;
  const d = await load(kind);
  if (!d) notFound();
  const { info, events, years, buildNow } = d;
  const next = events.find((e) => eventEnd(e) > buildNow);
  const briefs = await getBriefs();
  const past = events
    .filter((e) => eventEnd(e) <= buildNow)
    .map((e) => ({ e, briefs: reactionBriefs(briefs, e) }))
    .filter((x) => x.briefs.length)
    .reverse();
  const byYear = new Map<string, CalEvent[]>();
  for (const e of events) byYear.set(e.date.slice(0, 4), [...(byYear.get(e.date.slice(0, 4)) ?? []), e]);
  const others = MACRO_KINDS.filter((k): k is MacroKind => k !== kind);

  return (
    <article>
      <JsonLd data={breadcrumbs([["Home", "/"], ["Macro", "/macro"], [info.h1, `/macro/${kind}`]])} />
      <BackLink href="/macro">Macro calendar</BackLink>
      <PageTitle>
        {info.h1} {years}
      </PageTitle>
      <p className="mt-2 text-fg-2">
        {next && `${nextSentence(kind as MacroKind, next)} `}
        {info.lead}
      </p>

      <div className="mt-5">
        <NextCatalyst events={events} buildNow={buildNow} heading={`Next ${info.name}`} empty="No upcoming dates published yet." />
      </div>

      {[...byYear].map(([y, list]) => (
        <section key={y} aria-labelledby={`y${y}`} className="mt-8">
          <SectionHeading id={`y${y}`}>
            {info.name} {info.unit}s in {y}
          </SectionHeading>
          <CardList className="mt-2">
            {list.map((e) => {
              const isPast = eventEnd(e) <= buildNow;
              return (
                <li key={e.slug}>
                  <Link
                    href={`/events/${e.slug}`}
                    className="grid min-h-11 grid-cols-[1fr_auto] items-center gap-x-3 px-3 py-2.5 hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="min-w-0">
                      <span className={`block ${isPast ? "text-fg-2" : "text-fg"}`}>
                        {fmtDay(ymdParts(e.date))}
                        {/* Badges (same look as Badges.tsx), not plain accent text: accent-coloured words read as links. */}
                        {e === next && <span className={`${BADGE} border border-accent/60 text-accent`}>Next</span>}
                        {hasDotPlot(e) && <span className={`${BADGE} bg-surface-2 text-fg-2`}>Dot plot</span>}
                      </span>
                      <span className="block text-xs text-muted">{e.title}</span>
                    </span>
                    <span className="text-right font-mono text-sm tabular-nums text-fg-2">
                      {e.time} UTC
                      <span className="block text-xs text-muted">{fmtEt(e)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </CardList>
        </section>
      ))}
      <p className="mt-2 text-xs text-muted">
        Source:{" "}
        <ExternalLink follow href={info.source.url} className="inline-flex min-h-11 items-center text-accent underline">
          {info.source.label}
        </ExternalLink>
        {kind === "fomc" && ". Meeting dates for the next year are tentative until the Fed confirms them."}
      </p>

      {info.sections.map((s) => (
        <section key={s.heading} className="mt-8">
          <SectionHeading>{s.heading}</SectionHeading>
          {s.paragraphs.map((p, i) => (
            <p key={i} className="mt-2 leading-relaxed text-fg-2">
              {p}
            </p>
          ))}
        </section>
      ))}

      {past.length > 0 && (
        <section className="mt-8">
          <SectionHeading>Market briefs after past {info.name} {info.unit}s</SectionHeading>
          <CardList className="mt-2">
            {past.map(({ e, briefs }) =>
              briefs.map((b) => (
                <li key={b.slug}>
                  <Link href={`/briefs/${b.slug}`} className="flex min-h-11 flex-col justify-center gap-0.5 px-3 py-2.5 hover:bg-surface-2">
                    <span className="text-sm text-fg">
                      {b.kind === "morning" ? "Morning" : "Evening"} brief, <LocalTime iso={b.at} show="day" />
                    </span>
                    <span className="text-xs text-muted">After {e.title}</span>
                  </Link>
                </li>
              )),
            )}
          </CardList>
        </section>
      )}

      <nav aria-label="Other macro releases" className="mt-8 flex flex-wrap gap-x-5">
        {others.map((k) => (
          <Link key={k} href={`/macro/${k}`} className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">
            {MACRO[k].h1} →
          </Link>
        ))}
      </nav>
    </article>
  );
}
