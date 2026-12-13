// One dynamic segment serves two page types:
//   /briefs/YYYY-MM                    monthly archive
//   /briefs/YYYY-MM-DD-morning|evening single brief
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BriefCard, briefDescription, briefTitle } from "@/components/BriefCard";
import { CardList } from "@/components/CardList";
import { ExternalLink } from "@/components/ExternalLink";
import { PageTitle, SectionHeading } from "@/components/Headings";
import { LocalTime } from "@/components/LocalTime";
import { BackLink, PrevNext } from "@/components/PageNav";
import { getBrief, getBriefMonths, getBriefs } from "@/lib/data";
import { fmtMonth, MONTH_RE, NEWS_CATEGORY, plural, sourceLabel } from "@/lib/format";
import { JsonLd } from "@/components/JsonLd";
import { BASE_OPEN_GRAPH, breadcrumbs, ORGANIZATION, SITE_URL } from "@/lib/seo";

export const dynamicParams = false;

export async function generateStaticParams() {
  const months = (await getBriefMonths()).map(([m]) => ({ slug: m }));
  const briefs = (await getBriefs()).map((b) => ({ slug: b.slug }));
  return [...months, ...briefs];
}

/** Month with its briefs (newest first) and the neighbouring months that have briefs. */
async function getMonth(m: string) {
  const months = await getBriefMonths(); // newest first
  const i = months.findIndex(([k]) => k === m);
  if (i < 0) return undefined;
  return { briefs: months[i][1], older: months[i + 1]?.[0], newer: months[i - 1]?.[0] };
}

export async function generateMetadata({ params }: PageProps<"/briefs/[slug]">): Promise<Metadata> {
  const slug = (await params).slug;

  if (MONTH_RE.test(slug)) {
    const month = await getMonth(slug);
    if (!month) return {};
    const title = `Crypto market briefs, ${fmtMonth(slug)}`;
    const description = `${month.briefs.length} daily crypto market briefs from ${fmtMonth(slug)}: institutional flows, regulation, security incidents, macro and exchange news.`;
    return {
      title,
      description,
      alternates: { canonical: `/briefs/${slug}` },
      openGraph: { ...BASE_OPEN_GRAPH, title, description, url: `/briefs/${slug}` },
    };
  }

  const b = await getBrief(slug);
  if (!b) return {};
  const title = `Crypto ${briefTitle(b).replace(/^M|^E/, (c) => c.toLowerCase())}`;
  const description = briefDescription(b);
  return {
    title,
    description,
    alternates: { canonical: `/briefs/${b.slug}` },
    openGraph: { ...BASE_OPEN_GRAPH, title, description, url: `/briefs/${b.slug}`, type: "article", publishedTime: b.at },
  };
}

export default async function BriefsSlugPage({ params }: PageProps<"/briefs/[slug]">) {
  const slug = (await params).slug;
  return MONTH_RE.test(slug) ? <MonthPage month={slug} /> : <BriefPage slug={slug} />;
}

async function MonthPage({ month }: { month: string }) {
  const data = await getMonth(month);
  if (!data) notFound();
  return (
    <div>
      <JsonLd data={breadcrumbs([["Home", "/"], ["Briefs", "/briefs"], [fmtMonth(month), `/briefs/${month}`]])} />
      <BackLink href="/briefs">Briefs</BackLink>
      <PageTitle>Crypto market briefs, {fmtMonth(month)}</PageTitle>
      <p className="mt-2 text-sm text-muted">{plural(data.briefs.length, "brief")}, newest first.</p>
      <ul className="mt-4 space-y-3">
        {data.briefs.map((b) => (
          <li key={b.slug}>
            <BriefCard brief={b} />
          </li>
        ))}
      </ul>
      <PrevNext
        label="Other months"
        prev={data.older ? { href: `/briefs/${data.older}`, label: fmtMonth(data.older) } : undefined}
        next={data.newer ? { href: `/briefs/${data.newer}`, label: fmtMonth(data.newer) } : undefined}
        prevHint="Previous month"
        nextHint="Next month"
      />
    </div>
  );
}

async function BriefPage({ slug }: { slug: string }) {
  const b = await getBrief(slug);
  if (!b) notFound();
  const all = await getBriefs(); // newest first
  const i = all.findIndex((x) => x.slug === slug);
  const newer = all[i - 1];
  const older = all[i + 1];
  const url = `${SITE_URL}/briefs/${b.slug}`;
  const article = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: briefTitle(b),
    description: briefDescription(b),
    datePublished: b.at,
    url,
    mainEntityOfPage: url,
    image: `${SITE_URL}/opengraph-image.jpg`,
    author: ORGANIZATION,
    publisher: ORGANIZATION,
    about: [...new Set(b.news.flatMap((n) => n.assets))].slice(0, 10).map((a) => ({ "@type": "Thing", name: `$${a}` })),
  };

  return (
    <article>
      <JsonLd data={[article, breadcrumbs([["Home", "/"], ["Briefs", "/briefs"], [briefTitle(b), `/briefs/${b.slug}`]])]} />
      <BackLink href="/briefs">Briefs</BackLink>
      <PageTitle>{briefTitle(b)}</PageTitle>
      <p className="mt-1 text-sm text-muted">
        Published <LocalTime iso={b.at} />
      </p>

      {b.news.length > 0 && (
        <ol className="mt-5 space-y-3">
          {b.news.map((n, idx) => (
            <li key={idx} className="rounded-lg border border-line bg-surface p-4">
              {n.category && (
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  <span aria-hidden>{NEWS_CATEGORY[n.category].icon}</span> {NEWS_CATEGORY[n.category].label}
                </p>
              )}
              <h2 className="mt-1 font-medium leading-snug text-fg">{n.headline}</h2>
              {n.why && (
                <p className="mt-2 text-sm text-fg-2">
                  <span className="text-muted">Why it matters: </span>
                  {n.why}
                </p>
              )}
              {(n.assets.length > 0 || n.sources.length > 0) && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 text-sm">
                  {n.assets.length > 0 && <span className="font-mono text-accent">{n.assets.map((a) => `$${a}`).join(" ")}</span>}
                  {n.sources.map((s) => (
                    <ExternalLink key={s} href={s} className="inline-flex min-h-11 items-center text-fg-2 underline hover:text-fg">
                      {sourceLabel(s)}
                    </ExternalLink>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      {b.exchangeUpdates.length > 0 && (
        <section className="mt-8">
          <SectionHeading>
            <span aria-hidden>🔄</span> Exchange updates
          </SectionHeading>
          <CardList className="mt-2">
            {b.exchangeUpdates.map((u, idx) => (
              <li key={idx} className="px-3 py-2.5 text-sm">
                <span className="font-medium text-fg">{u.exchange}:</span> <span className="text-fg-2">{u.update}</span>
              </li>
            ))}
          </CardList>
        </section>
      )}

      {b.posts.length > 0 && (
        <details className="mt-8 rounded-lg border border-line" open={b.news.length === 0}>
          <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm text-fg-2 hover:text-fg">As posted on X ({b.posts.length} posts)</summary>
          <ol className="divide-y divide-line border-t border-line">
            {b.posts.map((p, idx) => (
              <li key={idx} className="whitespace-pre-wrap break-words px-3 py-3 text-sm text-fg-2">
                {p}
              </li>
            ))}
          </ol>
        </details>
      )}

      <PrevNext
        label="Other briefs"
        prev={older ? { href: `/briefs/${older.slug}`, label: briefTitle(older) } : undefined}
        next={newer ? { href: `/briefs/${newer.slug}`, label: briefTitle(newer) } : undefined}
        prevHint="Older"
        nextHint="Newer"
      />
    </article>
  );
}
