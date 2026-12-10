"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp, Play } from "lucide-react";
import { useState } from "react";
import type { YouTubeMeta } from "@/types/post";
import { SourceSymbol } from "./SourceIcon";

interface YouTubeCardProps {
  meta: YouTubeMeta;
  sourceUrl?: string | null;
  defaultExpanded?: boolean;
}

export function YouTubeCard({
  meta,
  sourceUrl,
  defaultExpanded = false,
}: YouTubeCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const videoId = meta.videoId;
  const watchUrl =
    sourceUrl || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : "");
  const thumbnailUrl =
    meta.thumbnailUrl ||
    (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "");

  return (
    <div className="print-avoid-break">
      {/* Compact Header: YouTube Symbol + Video Title + Expand Toggle */}
      <div className="flex min-h-[40px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <SourceSymbol type="youtube" className="h-5 w-5 shrink-0" />
          <div className="min-w-0">
            {watchUrl ? (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="YouTube에서 열기"
                className="block truncate text-sm font-medium leading-5 text-zinc-900 transition-colors hover:text-rose-600 dark:text-zinc-100 dark:hover:text-rose-300"
              >
                {meta.title || "YouTube 영상"}
              </a>
            ) : (
              <p className="truncate text-sm font-medium leading-5 text-zinc-900 dark:text-zinc-100">
                {meta.title || "YouTube 영상"}
              </p>
            )}
            {meta.channelName && (
              <p className="truncate text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                {meta.channelName}
              </p>
            )}
          </div>
        </div>

        {videoId && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-300/80 bg-white px-3 py-1 text-xs font-medium text-zinc-700 transition hover:border-rose-400/50 hover:text-rose-600 dark:border-white/15 dark:bg-white/[0.06] dark:text-zinc-200 dark:hover:border-rose-400/40 dark:hover:text-rose-300 print:hidden"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>접기</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" />
                <span>펼치기</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Interactive Player (screen only, mounted only when expanded) */}
      <AnimatePresence initial={false}>
        {expanded && videoId && (
          <motion.div
            key="yt-player"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden print:hidden"
          >
            <div className="pt-3">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`}
                  title={meta.title || "YouTube Video"}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Print / PDF Fallback Card */}
      <div className="hidden items-center gap-4 pt-3 print:flex">
        {thumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnailUrl}
            alt={meta.title || "YouTube Thumbnail"}
            className="h-16 w-28 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0 text-xs">
          <div className="font-semibold text-zinc-900">
            {meta.title || "YouTube 영상"}
          </div>
          {watchUrl && (
            <div className="mt-1 break-all text-zinc-600">{watchUrl}</div>
          )}
        </div>
      </div>
    </div>
  );
}
