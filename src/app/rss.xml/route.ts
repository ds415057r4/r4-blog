import { getPublishedPostsForFeed } from "@/lib/posts";
import { buildRssXml } from "@/lib/rss";
import { getSiteUrl, SITE_DESCRIPTION } from "@/lib/site";
import { getSiteTitle } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  let requestOrigin: string | undefined;
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    requestOrigin = undefined;
  }

  const siteUrl = getSiteUrl(requestOrigin);

  try {
    const posts = await getPublishedPostsForFeed(50);
    const xml = buildRssXml({
      siteTitle: getSiteTitle(),
      siteDescription: SITE_DESCRIPTION,
      siteUrl,
      posts,
    });

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to generate RSS feed:", error);
    return new Response("Failed to generate RSS feed", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}
