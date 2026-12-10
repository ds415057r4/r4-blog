import { ArrowLeft, BookOpen, EyeOff } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SourceCard } from "@/components/cards/SourceCard";
import { MarkdownRenderer } from "@/components/markdown/MarkdownRenderer";
import { PostDetailActions } from "@/components/post/PostDetailActions";
import { PublishCelebration } from "@/components/post/PublishCelebration";
import { TableOfContents } from "@/components/post/TableOfContents";
import {
  estimateReadingMinutes,
  extractHeadings,
} from "@/lib/markdown/reading-time";
import { getPostById } from "@/lib/posts";
import { getSessionUser } from "@/lib/supabase/server";
import { formatDateTime, getPostDisplayTitle } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { isOwner } = await getSessionUser();
  const { post } = await getPostById(id, isOwner);

  if (!post) {
    return { title: "글을 찾을 수 없습니다" };
  }

  return {
    title: getPostDisplayTitle(post),
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { isOwner } = await getSessionUser();
  const { post, isDemo } = await getPostById(id, isOwner);

  if (!post) {
    notFound();
  }

  const isMarkdown = post.display_mode === "long";
  const displayTitle = getPostDisplayTitle(post);
  const showTitleHeading =
    post.source_type === "text" || Boolean(post.title?.trim());
  const readingMinutes = estimateReadingMinutes(post.content);
  const headings = isMarkdown ? extractHeadings(post.content) : [];
  const publishedStr = formatDateTime(post.published_at || post.created_at);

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

      <article className="glass-card glass-card-static rounded-3xl p-6 sm:p-9 print:rounded-none print:border-0 print:p-0">
        {/* Primary Subject: Heading Title or External Source Card */}
        {showTitleHeading ? (
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
            {displayTitle}
          </h1>
        ) : (
          <>
            <h1 className="sr-only">{displayTitle}</h1>
            {post.source_type !== "text" && (
              <SourceCard
                sourceType={post.source_type}
                sourceUrl={post.source_url}
                sourceMeta={post.source_meta}
                defaultYouTubeExpanded={true}
              />
            )}
          </>
        )}

        {/* Meta Row (Date & Reading Time) */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <time
              dateTime={post.published_at || post.created_at}
              className="font-mono text-xs text-zinc-500 dark:text-zinc-400"
            >
              {publishedStr}
            </time>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
              <BookOpen className="h-3.5 w-3.5" />
              약 {readingMinutes}분 읽기
            </span>
            {post.status === "draft" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-300">
                <EyeOff className="h-3 w-3" />
                임시저장
              </span>
            )}
          </div>
        </div>

        {/* Owner-Only Action Bar (PDF / .md / Edit / Delete) */}
        {(isOwner || isDemo) && (
          <div className="mt-4">
            <PostDetailActions
              postId={post.id}
              isOwner={isOwner}
              isDemo={isDemo}
            />
          </div>
        )}

        {/* Source Embedded Card (when explicit custom title is shown above) */}
        {showTitleHeading && post.source_type !== "text" && (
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

        {/* Body: Keep the original formatting of older plain-text posts */}
        {post.content.trim() ? (
          <div className="mt-7 border-t border-zinc-200/70 pt-7 dark:border-white/[0.08]">
            {isMarkdown ? (
              <MarkdownRenderer content={post.content} />
            ) : (
              <p className="whitespace-pre-wrap break-words text-[15.5px] leading-[1.85] text-zinc-800 dark:text-zinc-200">
                {post.content}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-7 border-t border-zinc-200/70 pt-7 text-sm text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400">
            작성된 추가 코멘트가 없습니다.
          </p>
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
