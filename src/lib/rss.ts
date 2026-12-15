import { getPostDescription } from "@/lib/seo";
import { toAbsoluteUrl } from "@/lib/site";
import { getPostDisplayTitle } from "@/lib/utils";
import type { Post } from "@/types/post";

export function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function toRfc822Date(isoDate: string | null | undefined): string | null {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? null : date.toUTCString();
}

export function buildRssXml({
  siteTitle,
  siteDescription,
  siteUrl,
  posts,
}: {
  siteTitle: string;
  siteDescription: string;
  siteUrl: string;
  posts: Post[];
}): string {
  const published = posts.filter((post) => post.status === "published");
  const feedUrl = toAbsoluteUrl("/rss.xml", siteUrl);
  const homeUrl = toAbsoluteUrl("/", siteUrl);

  let latestDate: Date | null = null;
  for (const post of published) {
    const candidate = post.published_at || post.updated_at || post.created_at;
    if (!candidate) continue;
    const parsed = new Date(candidate);
    if (!Number.isNaN(parsed.getTime()) && (!latestDate || parsed.getTime() > latestDate.getTime())) {
      latestDate = parsed;
    }
  }

  const itemsXml = published
    .map((post) => {
      const postUrl = toAbsoluteUrl(`/posts/${post.id}`, siteUrl);
      const title = escapeXml(getPostDisplayTitle(post));
      const description = escapeXml(getPostDescription(post, 300));
      const pubDate = toRfc822Date(post.published_at || post.created_at);
      const categoriesXml = post.tags
        .map((tag) => tag.trim())
        .filter(Boolean)
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");

      return [
        "    <item>",
        `      <title>${title}</title>`,
        `      <link>${escapeXml(postUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>`,
        ...(pubDate ? [`      <pubDate>${pubDate}</pubDate>`] : []),
        `      <description>${description}</description>`,
        ...(categoriesXml ? [categoriesXml] : []),
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(siteTitle)}</title>`,
    `    <link>${escapeXml(homeUrl)}</link>`,
    `    <description>${escapeXml(siteDescription)}</description>`,
    "    <language>ko</language>",
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    ...(latestDate ? [`    <lastBuildDate>${latestDate.toUTCString()}</lastBuildDate>`] : []),
    ...(itemsXml ? [itemsXml] : []),
    "  </channel>",
    "</rss>",
  ].join("\n");
}
