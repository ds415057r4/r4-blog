import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { SourceSymbol } from "@/components/cards/SourceIcon";
import { buildPageMetadata } from "@/lib/seo";
import { getSiteTitle } from "@/lib/supabase/config";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "소개",
    description: "ds415057r4와 타임라인 블로그 소개",
    canonicalPath: "/about",
    siteTitle: getSiteTitle(),
  });
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-xl py-12 sm:py-20">
      <article className="glass-card glass-card-static space-y-5 rounded-3xl p-6 sm:p-9">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          ds415057r4
        </h1>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          읽고, 보고, 만들면서 남기고 싶은 생각과 작업 기록을 이 블로그에 시간순으로 정리합니다.
        </p>
        <a
          href="https://github.com/ds415057r4/r4-blog"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-zinc-200/80 px-4 text-xs font-semibold text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950 dark:border-white/10 dark:text-zinc-300 dark:hover:border-white/30 dark:hover:text-zinc-50"
        >
          <SourceSymbol type="github" />
          블로그 소스 코드
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      </article>
    </div>
  );
}
