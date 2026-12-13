import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { readSeriesForPost } from "@/lib/series/queries";

interface SeriesPostNavigationProps {
  postId: string;
  isOwner: boolean;
}

export async function SeriesPostNavigation({ postId, isOwner }: SeriesPostNavigationProps) {
  const series = await readSeriesForPost(postId, isOwner).catch((error: unknown) => {
    console.error("Failed to load series navigation:", error);
    return [];
  });
  if (!series.length) return null;

  return (
    <section
      aria-label="이 글의 시리즈"
      className="mt-8 space-y-5 border-t border-(--border-hairline) pt-6 xl:absolute xl:top-6 xl:left-full xl:mt-0 xl:ml-4 xl:w-44 xl:rounded-2xl xl:border xl:bg-(--bg-surface) xl:p-3 2xl:w-60 print:hidden"
    >
      {series.map(({ id, title, root, posts }) => {
        const headingId = `post-series-${id}`;
        const entries = [
          { id: root.id, title: root.title, label: "기준 글" },
          ...posts.map((post, index) => ({
            id: post.id,
            title: post.format === "short" ? "단문" : post.title,
            label: `${index + 1}화`,
          })),
        ];

        return (
          <nav key={id} aria-labelledby={headingId} className="space-y-3">
            <h2 id={headingId} className="text-sm font-semibold text-(--text-primary)">
              <Link href={`/series/${id}`} className="wrap-break-word hover:underline">
                {title}
              </Link>
            </h2>
            <ol className="divide-y divide-(--border-hairline) overflow-hidden rounded-xl border border-(--border-hairline)">
              {entries.map((entry) => {
                const current = entry.id === postId;
                const label = <span className="w-12 shrink-0 font-mono text-xs text-(--text-secondary) xl:w-8 2xl:w-12">{entry.label}</span>;
                const title = <span className="min-w-0 flex-1 wrap-break-word">{entry.title}</span>;
                return (
                  <li key={entry.id}>
                    {current ? (
                      <span aria-current="page" className="flex items-center gap-3 bg-(--bg-control-selected) px-3 py-2.5 text-sm font-semibold text-(--text-primary) xl:gap-2 xl:px-2">
                        {label}
                        {title}
                        <span className="shrink-0 text-xs text-(--text-secondary) xl:sr-only 2xl:not-sr-only">현재 글</span>
                      </span>
                    ) : (
                      <Link href={`/posts/${entry.id}`} className="flex items-center gap-3 px-3 py-2.5 text-sm text-(--text-primary) hover:bg-(--bg-control-selected) xl:gap-2 xl:px-2">
                        {label}
                        {title}
                        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-(--text-muted)" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        );
      })}
    </section>
  );
}
