import { ArrowLeft, BookOpen, EyeOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SourceCard } from "@/components/cards/SourceCard";
import { MarkdownRenderer } from "@/components/markdown/MarkdownRenderer";
import { ImagePostGallery } from "@/components/post/ImagePostGallery";
import { PostDetailActions } from "@/components/post/PostDetailActions";
import { PublishCelebration } from "@/components/post/PublishCelebration";
import { TableOfContents } from "@/components/post/TableOfContents";
import { SeriesPostNavigation } from "@/components/series/SeriesPostNavigation";
import { SeriesReferences } from "@/components/series/SeriesReferences";
import {
  estimateReadingMinutes,
  extractHeadings,
} from "@/lib/markdown/reading-time";
import { getPostById } from "@/lib/posts";
import { buildPostMetadata } from "@/lib/seo";
import { canCreateSeriesChild, readSeriesReferences } from "@/lib/series/queries";
import { getSiteUrl } from "@/lib/site";
import { getSiteTitle } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";
import { formatDateTime, getPostDisplayTitle } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function PostSeriesReferences({ postId, isOwner }: { postId: string; isOwner: boolean }) {
  const references = await readSeriesReferences(postId, isOwner).catch((error: unknown) => {
    console.error("Failed to load series references:", error);
    return [];
  });
  return <SeriesReferences references={references} />;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { isOwner } = await getSessionUser();
  const { post } = await getPostById(id, isOwner);

  if (!post) {
    return {
      title: "글을 찾을 수 없습니다",
      robots: { index: false, follow: false },
    };
  }

  return buildPostMetadata(post, getSiteTitle(), getSiteUrl());
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, isOwner } = await getSessionUser();
  const { post, isDemo } = await getPostById(id, isOwner);

  if (!post) {
    notFound();
  }

  const displayTitle = getPostDisplayTitle(post);
  const isShortEpisode = post.series_format === "short";
  const showTitleHeading = !isShortEpisode &&
    (post.source_type === "text" || Boolean(post.title?.trim()));
  const hasExternalSource = post.source_type !== "text" && post.source_type !== "image";
  const hasVisibleHeader = showTitleHeading || hasExternalSource;
  const bodySpacing = hasVisibleHeader ? "mt-7 pt-7" : "mt-4 pt-4";
  const readingMinutes = isShortEpisode || post.source_type === "image"
    ? null
    : estimateReadingMinutes(post.content);
  const headings = isShortEpisode ? [] : extractHeadings(post.content);
  const postDate = post.published_at || post.created_at;
  const canCreateChild =
    isOwner && user?.id === post.author_id && await canCreateSeriesChild(post.id);

  return (
    <div className="w-full space-y-6">
      {isOwner && post.status === "published" && (
        <PublishCelebration postId={post.id} />
      )}
      <div className="flex items-center justify-between gap-4 print:hidden">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/25 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>타임라인으로</span>
        </Link>
      </div>

      <article className="glass-card glass-card-static relative rounded-3xl p-6 sm:p-9 print:rounded-none print:border-0 print:p-0">
        <Suspense fallback={null}>
          <PostSeriesReferences postId={post.id} isOwner={isOwner} />
        </Suspense>

        {/* Primary Subject: Heading Title or External Source Card */}
        {showTitleHeading ? (
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
            {displayTitle}
          </h1>
        ) : (
          <>
            <h1 className="sr-only">{displayTitle}</h1>
            {hasExternalSource && (
              <SourceCard
                sourceType={post.source_type}
                sourceUrl={post.source_url}
                sourceMeta={post.source_meta}
                defaultYouTubeExpanded={true}
              />
            )}
          </>
        )}

        {(readingMinutes !== null || post.status === "draft") && (
          <div className={`flex flex-wrap items-center gap-2.5 ${hasVisibleHeader ? "mt-5" : ""}`}>
            {readingMinutes !== null && (
              <span className="inline-flex items-center gap-1 font-mono text-xs text-(--text-secondary)">
                <BookOpen aria-hidden="true" className="size-3.5" />
                약 {readingMinutes}분 읽기
              </span>
            )}
            {post.status === "draft" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-300">
                <EyeOff className="h-3 w-3" />
                임시저장
              </span>
            )}
          </div>
        )}

        {(isOwner || isDemo) && (
          <div className="mt-4">
            <PostDetailActions
              postId={post.id}
              isOwner={isOwner}
              isDemo={isDemo}
              canCreateChild={canCreateChild}
            />
          </div>
        )}

        {/* Source Embedded Card (when explicit custom title is shown above) */}
        {showTitleHeading && hasExternalSource && (
          <div className="mt-6">
            <SourceCard
              sourceType={post.source_type}
              sourceUrl={post.source_url}
              sourceMeta={post.source_meta}
              defaultYouTubeExpanded={true}
            />
          </div>
        )}

        {/* Table of Contents (for structured long articles) */}
        {headings.length >= 2 && (
          <div className="mt-6">
            <TableOfContents headings={headings} />
          </div>
        )}

        {/* Body */}
        {post.source_type === "image" ? (
          <div className={hasVisibleHeader ? "mt-6" : "mt-4"}><ImagePostGallery content={post.content} /></div>
        ) : post.content.trim() ? (
          <div className={`border-t border-zinc-200/70 dark:border-white/[0.08] ${bodySpacing}`}>
            <MarkdownRenderer content={post.content} />
          </div>
        ) : (
          <p className={`border-t border-zinc-200/70 text-sm text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400 ${bodySpacing}`}>
            작성된 추가 코멘트가 없습니다.
          </p>
        )}

        <time dateTime={postDate} className="mt-5 block font-mono text-xs text-(--text-secondary)">
          {formatDateTime(postDate)}
        </time>

        {!isShortEpisode && (
          <Suspense fallback={null}>
            <SeriesPostNavigation postId={post.id} isOwner={isOwner} />
          </Suspense>
        )}

        {/* Tags Footer */}
        {post.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2 border-t border-zinc-200/70 pt-5 dark:border-white/[0.08]">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-zinc-200/80 bg-zinc-100/80 px-3 py-1 font-mono text-xs text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
