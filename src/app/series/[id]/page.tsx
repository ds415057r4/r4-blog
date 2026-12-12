import { ArrowLeft, ChevronRight, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SERIES_ACTION_CLASS } from "@/components/series/styles";
import { readSeries } from "@/lib/series/queries";
import { getSessionUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function SeriesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { isOwner } = await getSessionUser();
  const series = await readSeries(id, isOwner);
  if (!series) notFound();

  return (
    <article className="mx-auto max-w-2xl space-y-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/series" className={SERIES_ACTION_CLASS}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          시리즈 목록
        </Link>
        {isOwner && (
          <Link href={`/series/${series.id}/edit`} className={SERIES_ACTION_CLASS}>
            <Pencil aria-hidden="true" className="size-4" />
            시리즈 편집
          </Link>
        )}
      </div>

      <div className="space-y-3">
        <h1 className="wrap-break-word text-3xl font-bold tracking-tight text-(--text-primary)">{series.title}</h1>
        {series.description && (
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-(--text-secondary)">{series.description}</p>
        )}
        {isOwner && series.root?.status !== "published" && (
          <p className="text-sm text-(--text-secondary)">
            {series.root ? "기준 글을 발행하면 시리즈가 공개됩니다." : "기준 글을 지정하면 시리즈를 다시 공개할 수 있습니다."}
          </p>
        )}
      </div>

      {series.root && (
        <Link href={`/posts/${series.root.id}`} className="glass-card flex items-center gap-3 rounded-3xl p-5 text-sm text-(--text-primary) sm:px-6">
          <span className="shrink-0 text-xs text-(--text-secondary)">기준 글</span>
          <span className="min-w-0 flex-1 wrap-break-word font-semibold">{series.root.title}</span>
          {series.root.status === "draft" && <span className="shrink-0 text-xs text-(--text-muted)">임시저장</span>}
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-(--text-muted)" />
        </Link>
      )}

      <h2 className="font-semibold text-(--text-primary)">하위 글</h2>
      {series.posts.length === 0 ? (
        <p className="glass-card glass-card-static rounded-3xl p-6 text-sm text-(--text-secondary)">
          아직 표시할 하위 글이 없습니다.
        </p>
      ) : (
        <ol className="glass-card glass-card-static divide-y divide-(--border-hairline) rounded-3xl px-4 sm:px-6">
          {series.posts.map((post, index) => (
            <li key={post.id}>
              <Link href={`/posts/${post.id}`} className="flex items-center gap-3 py-4 text-sm text-(--text-primary) hover:underline">
                <span className="shrink-0 font-mono text-xs text-(--text-secondary)">{index + 1}화</span>
                <span className="min-w-0 flex-1 wrap-break-word font-medium">{post.title}</span>
                {post.status === "draft" && <span className="shrink-0 text-xs text-amber-700 dark:text-amber-300">임시저장</span>}
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-(--text-muted)" />
              </Link>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
