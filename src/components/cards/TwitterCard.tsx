"use client";

import { useState } from "react";
import type { TwitterMeta } from "@/types/post";
import { SourceSymbol } from "./SourceIcon";

interface TwitterCardProps {
  meta: TwitterMeta;
  sourceUrl?: string | null;
}

function getInitials(name: string, handle: string): string {
  const src = (name || handle || "X").trim();
  return src.slice(0, 2).toUpperCase();
}

export function TwitterCard({ meta, sourceUrl }: TwitterCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const cleanHandle = meta.authorHandle.replace(/^@/, "");
  const showImage = Boolean(meta.authorAvatarUrl) && !imgFailed;

  return (
    <div className="print-avoid-break">
      <div className="flex min-h-[40px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={meta.authorAvatarUrl}
              alt={meta.authorName || cleanHandle || "Twitter author"}
              onError={() => setImgFailed(true)}
              className="h-10 w-10 shrink-0 rounded-full border border-zinc-200 object-cover ring-1 ring-sky-400/20 dark:border-white/15"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sky-400/30 bg-gradient-to-br from-sky-500/20 via-blue-500/20 to-purple-500/20 text-xs font-semibold text-sky-700 dark:text-sky-200">
              {getInitials(meta.authorName, cleanHandle)}
            </div>
          )}

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-5 text-zinc-900 dark:text-zinc-100">
              {meta.authorName || cleanHandle || "Twitter / X 작성자"}
            </p>
            {cleanHandle && (
              <p className="truncate font-mono text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                @{cleanHandle}
              </p>
            )}
          </div>
        </div>

        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="원본 트윗 보기"
            aria-label="원본 트윗 보기"
            className="inline-flex shrink-0 items-center text-zinc-400 transition hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-zinc-100"
          >
            <SourceSymbol type="twitter" className="h-4 w-4" />
          </a>
        ) : (
          <span className="inline-flex shrink-0 items-center text-zinc-400 dark:text-zinc-500">
            <SourceSymbol type="twitter" className="h-4 w-4" />
          </span>
        )}
      </div>

      {meta.tweetText && (
        <p className="mt-3 whitespace-pre-wrap text-[14.5px] leading-relaxed text-zinc-800 dark:text-zinc-200">
          {meta.tweetText}
        </p>
      )}

      {meta.mediaUrls && meta.mediaUrls.length > 0 && (
        <div
          className={`mt-3 grid gap-2 ${meta.mediaUrls.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
        >
          {meta.mediaUrls.slice(0, 4).map((mediaUrl, idx) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${mediaUrl}-${idx}`}
              src={mediaUrl}
              alt="트윗 첨부 이미지"
              className="max-h-64 w-full rounded-xl border border-zinc-200/70 object-cover dark:border-white/10"
            />
          ))}
        </div>
      )}
    </div>
  );
}
