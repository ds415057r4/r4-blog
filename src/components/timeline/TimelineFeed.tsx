"use client";

import { EyeOff, Loader2, RotateCcw, Search, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SourceSymbol } from "@/components/cards/SourceIcon";
import { TIMELINE_PAGE_SIZE } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { Post, SourceType } from "@/types/post";
import { TimelineItem } from "./TimelineItem";

interface TimelineFeedProps {
  initialPosts: Post[];
  initialHasMore: boolean;
  availableTags: string[];
  isOwner: boolean;
}

const FILTER_TABS: Array<{ key: SourceType | "all"; label: string }> = [
  { key: "all", label: "전체" },
  { key: "text", label: "글" },
  { key: "youtube", label: "YouTube" },
  { key: "twitter", label: "Twitter" },
  { key: "github", label: "GitHub" },
];

export function TimelineFeed({
  initialPosts,
  initialHasMore,
  availableTags,
  isOwner,
}: TimelineFeedProps) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [source, setSource] = useState<SourceType | "all">("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [includeDrafts, setIncludeDrafts] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);

  const isFirstRender = useRef(true);
  const loadingMoreRef = useRef(false);
  const requestIdRef = useRef(0);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchPosts = useCallback(
    async (opts: {
      nextOffset: number;
      append: boolean;
      src: SourceType | "all";
      tag: string | null;
      q: string;
      drafts: boolean;
    }) => {
      if (opts.append) {
        if (loadingMoreRef.current) return;
        loadingMoreRef.current = true;
        setLoadingMore(true);
        setLoadMoreError(false);
      } else {
        loadingMoreRef.current = false;
        setLoadingMore(false);
        setLoadMoreError(false);
        setLoading(true);
      }

      const currentRequestId = ++requestIdRef.current;

      try {
        const params = new URLSearchParams();
        if (opts.src !== "all") params.set("source", opts.src);
        if (opts.tag) params.set("tag", opts.tag);
        if (opts.q) params.set("q", opts.q);
        if (opts.drafts) params.set("includeDrafts", "true");
        params.set("offset", String(opts.nextOffset));
        params.set("limit", String(TIMELINE_PAGE_SIZE));

        const res = await fetch(`/api/posts?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as {
          posts: Post[];
          hasMore: boolean;
        };

        if (requestIdRef.current !== currentRequestId) {
          return;
        }

        if (opts.append) {
          setPosts((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            const fresh = data.posts.filter((p) => !seen.has(p.id));
            return [...prev, ...fresh];
          });
          setHasMore(data.posts.length > 0 && data.hasMore);
        } else {
          setPosts(data.posts);
          setHasMore(data.hasMore);
        }
      } catch {
        if (requestIdRef.current === currentRequestId && opts.append) {
          setLoadMoreError(true);
        }
      } finally {
        if (requestIdRef.current === currentRequestId) {
          if (opts.append) {
            loadingMoreRef.current = false;
            setLoadingMore(false);
          } else {
            setLoading(false);
          }
        }
      }
    },
    []
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    fetchPosts({
      nextOffset: 0,
      append: false,
      src: source,
      tag: selectedTag,
      q: debouncedQuery,
      drafts: includeDrafts,
    });
  }, [source, selectedTag, debouncedQuery, includeDrafts, fetchPosts]);

  const loadNextPage = useCallback(() => {
    if (!hasMore || loading || loadMoreError || loadingMoreRef.current) {
      return;
    }

    void fetchPosts({
      nextOffset: posts.length,
      append: true,
      src: source,
      tag: selectedTag,
      q: debouncedQuery,
      drafts: includeDrafts,
    });
  }, [
    hasMore,
    loading,
    loadMoreError,
    posts.length,
    source,
    selectedTag,
    debouncedQuery,
    includeDrafts,
    fetchPosts,
  ]);

  useEffect(() => {
    if (!hasMore || loading || loadMoreError) return;
    const target = loadMoreSentinelRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadNextPage();
        }
      },
      { rootMargin: "240px 0px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, loading, loadMoreError, loadNextPage]);

  const handleTagToggle = (tag: string) => {
    setSelectedTag((prev) => (prev === tag ? null : tag));
  };

  const resetFilters = () => {
    setSource("all");
    setSelectedTag(null);
    setSearchInput("");
    setDebouncedQuery("");
  };

  const hasActiveFilter =
    source !== "all" || Boolean(selectedTag) || Boolean(debouncedQuery);

  return (
    <div className="space-y-6">
      {/* Compact Search & Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Pill */}
          <div className="relative h-10.5 rounded-full border border-zinc-200/80 bg-white/95 backdrop-blur-md transition focus-within:border-zinc-400 sm:flex-1 dark:border-white/[0.1] dark:bg-[#0b0d13]/90 dark:focus-within:border-white/30">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="제목, 생각, 출처 검색..."
              aria-label="타임라인 검색"
              className="block h-full w-full rounded-full bg-transparent pr-9 pl-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="검색어 지우기"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {isOwner && (
            <button
              type="button"
              onClick={() => setIncludeDrafts((prev) => !prev)}
              className={cn(
                "inline-flex h-10.5 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition",
                includeDrafts
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-zinc-200/80 bg-white/80 text-zinc-600 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:text-zinc-200"
              )}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>임시저장 포함</span>
            </button>
          )}
        </div>

        {/* Source Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const active = source === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSource(tab.key)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                  active
                    ? "prismatic-border prismatic-border-always border-transparent bg-zinc-900 text-white dark:bg-white/[0.1] dark:text-zinc-50"
                    : "border-zinc-200/80 bg-white/75 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-zinc-200"
                )}
              >
                {tab.key !== "all" && (
                  <SourceSymbol type={tab.key} className="h-3.5 w-3.5" />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tag Filter Strip */}
        {(availableTags.length > 0 || hasActiveFilter) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {availableTags.slice(0, 14).map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleTagToggle(tag)}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition",
                    active
                      ? "border-sky-400/50 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      : "border-zinc-200/70 bg-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-800 dark:border-white/[0.08] dark:text-zinc-500 dark:hover:border-white/20 dark:hover:text-zinc-300"
                  )}
                >
                  #{tag}
                </button>
              );
            })}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                title="필터 초기화"
                aria-label="필터 초기화"
                className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-full border border-zinc-200/70 bg-transparent text-zinc-500 transition hover:border-zinc-300 hover:text-zinc-800 dark:border-white/[0.08] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-zinc-200"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Timeline Stream */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-zinc-500 dark:text-zinc-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          <span className="text-sm">타임라인 불러오는 중...</span>
        </div>
      ) : posts.length === 0 ? (
        <div className="glass-card fluted-glass rounded-3xl p-10 text-center">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
            조건에 맞는 기록이 없습니다.
          </p>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            검색어나 필터를 바꾸거나 첫 번째 타임라인 기록을 남겨보세요.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-full border border-zinc-300 px-4 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
            >
              전체 보기
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {(() => {
            const firstPost = posts[0];
            const firstIsLong = firstPost?.display_mode === "long";
            const firstHasVisibleTitle =
              firstPost &&
              (firstIsLong ||
                firstPost.source_type === "text" ||
                Boolean(firstPost.title?.trim()));
            const firstHasBadges =
              firstPost && (firstPost.status === "draft" || firstIsLong);
            const firstPostUsesSourceHeader = Boolean(
              firstPost &&
                !firstHasVisibleTitle &&
                !firstHasBadges &&
                !firstIsLong &&
                firstPost.source_type !== "text"
            );

            return (
              <div className="relative flex flex-col gap-5">
                {posts.map((post) => (
                  <TimelineItem
                    key={post.id}
                    post={post}
                    activeTag={selectedTag}
                    onTagClick={handleTagToggle}
                  />
                ))}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute bottom-4 left-[11.5px] w-px bg-gradient-to-b from-zinc-300 via-zinc-200 to-zinc-200/20 sm:left-[107.5px] dark:from-white/20 dark:via-white/[0.12] dark:to-transparent",
                    firstPostUsesSourceHeader
                      ? "top-[36px] sm:top-[44px]"
                      : "top-[36px] sm:top-[38px]"
                  )}
                />
              </div>
            );
          })()}

          {loadingMore && (
            <div className="flex items-center justify-center gap-2 pl-8 pt-2 text-xs text-zinc-500 sm:pl-[136px] dark:text-zinc-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>불러오는 중...</span>
            </div>
          )}

          {loadMoreError && hasMore && (
            <div className="pl-8 pt-2 sm:pl-[136px]">
              <button
                type="button"
                onClick={() =>
                  void fetchPosts({
                    nextOffset: posts.length,
                    append: true,
                    src: source,
                    tag: selectedTag,
                    q: debouncedQuery,
                    drafts: includeDrafts,
                  })
                }
                className="prismatic-border inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-200/80 bg-white/80 py-3 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.07]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>다시 불러오기</span>
              </button>
            </div>
          )}

          {hasMore && !loadMoreError && (
            <div
              ref={loadMoreSentinelRef}
              aria-hidden="true"
              className="h-6 w-full"
            />
          )}
        </div>
      )}
    </div>
  );
}
