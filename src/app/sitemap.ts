import type { MetadataRoute } from "next";
import { getPublishedPostsForSitemap } from "@/lib/posts";
import { listPublicSeriesForSitemap } from "@/lib/series/queries";
import { getSiteUrl, toAbsoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function toValidDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function getLatestDate(values: Array<string | null | undefined>): Date | undefined {
  let latest: Date | undefined;
  for (const value of values) {
    const parsed = toValidDate(value);
    if (parsed && (!latest || parsed.getTime() > latest.getTime())) {
      latest = parsed;
    }
  }
  return latest;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [posts, seriesList] = await Promise.all([
    getPublishedPostsForSitemap(),
    listPublicSeriesForSitemap(),
  ]);

  const latestPostDate = getLatestDate(
    posts.map((post) => post.updated_at || post.published_at || post.created_at)
  );
  const latestSeriesDate = getLatestDate(
    seriesList.map((entry) => entry.updated_at)
  );

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: toAbsoluteUrl("/", siteUrl),
      ...(latestPostDate ? { lastModified: latestPostDate } : {}),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: toAbsoluteUrl("/series", siteUrl),
      ...(latestSeriesDate ? { lastModified: latestSeriesDate } : {}),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: toAbsoluteUrl("/about", siteUrl),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => {
    const lastModified = toValidDate(
      post.updated_at || post.published_at || post.created_at
    );
    return {
      url: toAbsoluteUrl(`/posts/${post.id}`, siteUrl),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "monthly",
      priority: 0.7,
    };
  });

  const seriesEntries: MetadataRoute.Sitemap = seriesList.map((entry) => {
    const lastModified = toValidDate(entry.updated_at);
    return {
      url: toAbsoluteUrl(`/series/${entry.id}`, siteUrl),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "weekly",
      priority: 0.7,
    };
  });

  return [...staticEntries, ...postEntries, ...seriesEntries];
}
