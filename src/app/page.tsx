import { Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { TimelineFeed } from "@/components/timeline/TimelineFeed";
import { TIMELINE_PAGE_SIZE } from "@/lib/constants";
import { getTimelinePosts } from "@/lib/posts";
import { buildPageMetadata } from "@/lib/seo";
import { SITE_DESCRIPTION } from "@/lib/site";
import { getSiteTitle } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    description: SITE_DESCRIPTION,
    canonicalPath: "/",
    siteTitle: getSiteTitle(),
  });
}

export default async function HomePage() {
  const [{ posts, hasMore, availableTags, isDemo }, { isOwner }] =
    await Promise.all([
      getTimelinePosts({ offset: 0, limit: TIMELINE_PAGE_SIZE }),
      getSessionUser(),
    ]);

  return (
    <div className="space-y-6">
      {isDemo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/25 bg-sky-500/[0.07] px-4 py-3 text-xs text-sky-800 dark:text-sky-200 print:hidden">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-sky-400" />
            <span>
              <strong>데모 모드</strong>로 샘플 타임라인을 표시 중입니다.{" "}
              <code className="rounded bg-black/10 px-1 py-0.5 font-mono dark:bg-white/10">
                .env.local
              </code>
              에 Supabase를 연결하면 실제 DB가 활성화됩니다.
            </span>
          </div>
          <Link
            href="/write"
            className="rounded-full border border-sky-400/40 bg-sky-500/15 px-3 py-1 font-medium text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-200"
          >
            에디터 · URL 파서 체험 →
          </Link>
        </div>
      )}

      <TimelineFeed
        initialPosts={posts}
        initialHasMore={hasMore}
        availableTags={availableTags}
        isOwner={isOwner}
      />
    </div>
  );
}
