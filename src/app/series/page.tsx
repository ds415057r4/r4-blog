import { ChevronRight, ListOrdered, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SERIES_ACTION_CLASS } from "@/components/series/styles";
import { buildPageMetadata } from "@/lib/seo";
import { listSeries } from "@/lib/series/queries";
import { getSiteTitle } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: "시리즈",
    description: "작성자가 주제별로 묶고 순서를 정리한 연재 시리즈 목록",
    canonicalPath: "/series",
    siteTitle: getSiteTitle(),
  });
}

export default async function SeriesPage() {
  const { isOwner } = await getSessionUser();
  const series = await listSeries(isOwner);

  return (
    <section className="mx-auto max-w-2xl space-y-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-(--text-primary)">시리즈</h1>
        {isOwner && (
          <Link href="/series/new" className={SERIES_ACTION_CLASS}>
            <Plus aria-hidden="true" className="size-4" />
            시리즈 만들기
          </Link>
        )}
      </div>

      {series.length === 0 ? (
        <p className="glass-card glass-card-static rounded-3xl p-6 text-sm text-(--text-secondary)">
          {isOwner ? "아직 만든 시리즈가 없습니다." : "아직 공개된 시리즈가 없습니다."}
        </p>
      ) : (
        <ul className="space-y-3">
          {series.map((entry) => (
            <li key={entry.id}>
              <Link href={`/series/${entry.id}`} className="glass-card flex items-start gap-3 rounded-3xl p-5 sm:p-6">
                <ListOrdered aria-hidden="true" className="mt-1 size-4 shrink-0 text-(--text-muted)" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h2 className="wrap-break-word text-base font-semibold text-(--text-primary)">{entry.title}</h2>
                  {entry.description && (
                    <p className="line-clamp-2 wrap-break-word text-sm text-(--text-secondary)">{entry.description}</p>
                  )}
                  {entry.root && <p className="line-clamp-1 wrap-break-word text-xs text-(--text-secondary)">기준 글 · {entry.root.title}</p>}
                  <p className="text-xs text-(--text-secondary)">
                    하위 글 {entry.episodeCount}편
                    {entry.root?.status !== "published" && " · 비공개"}
                  </p>
                </div>
                <ChevronRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-(--text-muted)" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
