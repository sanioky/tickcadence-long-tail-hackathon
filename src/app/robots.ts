import type { MetadataRoute } from "next";

// Static export: generated once at build time into out/robots.txt.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://tickcadence.com/sitemap.xml",
    host: "https://tickcadence.com",
  };
}
