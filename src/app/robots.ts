import type { MetadataRoute } from "next";
import { getSiteUrl, toAbsoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/post-images/"],
      disallow: [
        "/login",
        "/write",
        "/edit/",
        "/series/new",
        "/series/*/edit",
        "/api/",
      ],
    },
    sitemap: toAbsoluteUrl("/sitemap.xml", siteUrl),
  };
}
