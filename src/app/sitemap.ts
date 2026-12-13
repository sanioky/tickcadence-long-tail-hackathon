import type { MetadataRoute } from "next";
import { getBriefMonths, getBriefs, getEventMonths, getEvents } from "@/lib/data";
import { MACRO_KINDS } from "@/lib/macro";
import { getUnlockNetworks } from "@/lib/unlock-rows";

// Static export: generated once at build time into out/sitemap.xml.
export const dynamic = "force-static";

const SITE = "https://tickcadence.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, briefs, eventMonths, briefMonths, networks] = await Promise.all([getEvents(), getBriefs(), getEventMonths(), getBriefMonths(), getUnlockNetworks()]);
  const latestBrief = briefs[0]?.at;
  return [
    { url: `${SITE}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/events`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE}/unlocks`, changeFrequency: "daily", priority: 0.8 },
    ...networks.map((n) => ({ url: `${SITE}/unlocks/${n.id}`, changeFrequency: "daily" as const, priority: 0.7 })),
    { url: `${SITE}/briefs`, changeFrequency: "daily", priority: 0.8, ...(latestBrief && { lastModified: latestBrief }) },
    { url: `${SITE}/macro`, changeFrequency: "weekly", priority: 0.8 },
    ...MACRO_KINDS.map((k) => ({ url: `${SITE}/macro/${k}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...eventMonths.map(([m]) => ({ url: `${SITE}/events/${m}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...events.map((e) => ({ url: `${SITE}/events/${e.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...briefMonths.map(([m, list]) => ({ url: `${SITE}/briefs/${m}`, lastModified: list[0].at, changeFrequency: "daily" as const, priority: 0.5 })),
    ...briefs.map((b) => ({ url: `${SITE}/briefs/${b.slug}`, lastModified: b.at, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
