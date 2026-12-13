"use client";

import { CornerDownRight, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { SourceCard } from "@/components/cards/SourceCard";
import { ImagePostGallery } from "@/components/post/ImagePostGallery";
import { cn, formatDate, getPostDisplayTitle } from "@/lib/utils";
import type { Post } from "@/types/post";

interface TimelineItemProps {
  post: Post;
  onTagClick?: (tag: string) => void;
  activeTag?: string | null;
}

function hasTitle(post: Post): boolean {
  return post.series_format !== "short" &&
    (post.source_type === "text" || Boolean(post.title?.trim()));
}

export function usesSourceTopHeader(post: Post): boolean {
  return post.source_type === "image" ||
    (post.source_type !== "text" && !hasTitle(post) && post.status !== "draft");
}

function TimelineNode({ position }: { position: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute z-10 flex size-4 items-center justify-center rounded-full border border-zinc-300 bg-(--bg-canvas) transition-all duration-300 group-hover:border-sky-400 group-hover:shadow-md group-hover:shadow-sky-400/45 dark:border-white/30",
        position
      )}
    >
      <span className="size-1.5 rounded-full bg-zinc-400 transition-colors duration-300 group-hover:bg-sky-400 dark:bg-zinc-500" />
    </span>
  );
}

export function TimelineItem({
  post,
  onTagClick,
  activeTag,
}: TimelineItemProps) {
  const router = useRouter();
  const displayDate = formatDate(post.published_at || post.created_at);
  const displayTitle = getPostDisplayTitle(post);
  const hasVisibleTitle = hasTitle(post);
  const hasBadges = post.status === "draft";
  const sourceTopHeader = usesSourceTopHeader(post);
  const references = post.series_references ?? [];

  const badgeElements = (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-300">
      <EyeOff className="h-3 w-3" />
      임시저장
    </span>
  );

  const handleCardClick = (e: MouseEvent<HTMLElement>) => {
    const selection = window.getSelection()?.toString().trim();
    if (selection) return;

    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        "a, button, iframe, input, textarea, [data-no-card-nav]"
      )
    ) {
      return;
    }

    const href = `/posts/${post.id}`;
    if (e.metaKey || e.ctrlKey) {
      window.open(href, "_blank", "noopener,noreferrer");
      return;
    }

    router.push(href);
  };

  return (
    <div className="group relative z-10 pl-8 sm:pl-[136px]">
      {/* Desktop Date Column (left of the vertical timeline line) */}
      <time
        dateTime={post.published_at || post.created_at}
        className={`hidden sm:flex absolute top-6 left-0 w-[88px] items-center justify-end font-mono text-xs leading-none text-zinc-400 transition-colors duration-200 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-sky-300 ${
          sourceTopHeader ? "h-10" : "h-7"
        }`}
      >
        {displayDate}
      </time>

      {!references.length && (
        <TimelineNode position={cn(
          "top-7 left-1 sm:left-25",
          sourceTopHeader ? "sm:top-9" : "sm:top-7.5"
        )} />
      )}

      <article
        onClick={handleCardClick}
        className="glass-card cursor-pointer rounded-3xl px-5 py-6 sm:p-6"
      >
        {!hasVisibleTitle && (
          <Link href={`/posts/${post.id}`} className="sr-only">
            {displayTitle} 상세 보기
          </Link>
        )}
        {/* Mobile Date & Badges Row */}
        <div className="mb-2.5 flex h-6 flex-wrap items-center justify-between gap-2 sm:hidden">
          <time
            dateTime={post.published_at || post.created_at}
            className="font-mono text-xs text-zinc-500 dark:text-zinc-400"
          >
            {displayDate}
          </time>
          {hasBadges && (
            <div className="flex items-center gap-1.5">{badgeElements}</div>
          )}
        </div>

        {references.length > 0 && (
          <div role="group" aria-label="기준 글" className="relative mb-3 flex items-start gap-2">
            <TimelineNode position="top-0.5 -left-12 -translate-x-px sm:-left-15" />
            <span className="flex size-5 shrink-0 items-center justify-center text-(--text-secondary)">
              <CornerDownRight aria-hidden="true" className="size-3.5" />
            </span>
            <div className="flex min-w-0 flex-wrap gap-x-2 gap-y-1">
              {references.map((root) => (
                <Link
                  key={root.id}
                  href={`/posts/${root.id}`}
                  className="min-w-0 wrap-break-word text-sm leading-5 font-semibold text-(--text-primary) underline decoration-(--border-hairline) underline-offset-4 hover:decoration-current"
                >
                  {root.title}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Desktop Title + Badges Row */}
        {hasVisibleTitle ? (
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold leading-7 tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-[19px]">
              <Link
                href={`/posts/${post.id}`}
                className="transition-colors hover:text-sky-600 dark:hover:text-sky-300"
              >
                {displayTitle}
              </Link>
            </h2>
            {hasBadges && (
              <div className="hidden h-7 shrink-0 items-center gap-1.5 sm:flex">
                {badgeElements}
              </div>
            )}
          </div>
        ) : (
          hasBadges && (
            <div className="mb-2.5 hidden h-7 items-center justify-end gap-1.5 sm:flex">
              {badgeElements}
            </div>
          )
        )}

        {post.source_type !== "text" && post.source_type !== "image" && (
          <div className={hasVisibleTitle ? "mt-3" : ""}>
            <SourceCard
              sourceType={post.source_type}
              sourceUrl={post.source_url}
              sourceMeta={post.source_meta}
              defaultYouTubeExpanded={false}
            />
          </div>
        )}

        {post.source_type === "image" ? (
          <ImagePostGallery content={post.content} />
        ) : post.content.trim() && (
          <div
            className={
              post.source_type !== "text"
                ? "mt-4 border-t border-zinc-200/70 pt-3.5 dark:border-white/[0.07]"
                : "mt-4"
            }
          >
            <p className="line-clamp-3 whitespace-pre-wrap break-words text-[14.5px] leading-[1.75] text-zinc-700 dark:text-zinc-300">
              {post.content}
            </p>
          </div>
        )}

        {/* Footer: Tags */}
        {post.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 pt-1">
            {post.tags.map((tag) => {
              const isSelected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick?.(tag)}
                  className={
                    isSelected
                      ? "rounded-full border border-sky-400/50 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[11px] text-sky-700 dark:text-sky-300"
                      : "rounded-full border border-zinc-200/80 bg-zinc-100/80 px-2.5 py-0.5 font-mono text-[11px] text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:border-white/25 dark:hover:text-zinc-200"
                  }
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        )}
      </article>
    </div>
  );
}
