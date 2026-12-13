import type { Metadata } from "next";

export const SITE_URL = "https://tickcadence.com";
export const SOCIAL_IMAGE_ALT = "TickCadence: crypto catalyst calendar and daily briefs";

/**
 * Base Open Graph fields for pages that set their own `openGraph`.
 * A page-level `openGraph` replaces the root one entirely (including the file-convention app/opengraph-image.jpg),
 * so pages spread this to keep the site name and the social card. URLs resolve against metadataBase.
 */
export const BASE_OPEN_GRAPH = {
  siteName: "TickCadence",
  images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: SOCIAL_IMAGE_ALT, type: "image/jpeg" }],
} satisfies Metadata["openGraph"];

/** Same for `twitter`: a page-level object replaces the root one (card type and @site). */
export const BASE_TWITTER = { card: "summary_large_image", site: "@TickCadence" } satisfies Metadata["twitter"];

// ---- JSON-LD (schema.org structured data, rendered with <JsonLd>) ----

export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "TickCadence",
  url: SITE_URL,
  logo: `${SITE_URL}/icon.png`,
  email: "contact@tickcadence.com",
  sameAs: ["https://x.com/TickCadence"],
};

/** BreadcrumbList from [name, path] pairs, home page first. */
export function breadcrumbs(items: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${path}` })),
  };
}
