import { List } from "lucide-react";
import type { HeadingItem } from "@/lib/markdown/reading-time";

export function TableOfContents({ headings }: { headings: HeadingItem[] }) {
  if (headings.length < 2) return null;

  return (
    <nav
      aria-label="목차"
      className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-white/[0.08] dark:bg-white/[0.03] print:hidden"
    >
      <div className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        <List className="h-3.5 w-3.5" />
        <span>목차</span>
      </div>
      <ul className="space-y-1.5 text-xs">
        {headings.map((h) => (
          <li
            key={h.id}
            style={{ paddingLeft: `${Math.max(0, h.level - 1) * 12}px` }}
          >
            <a
              href={`#${h.id}`}
              className="block truncate text-zinc-600 transition hover:text-sky-600 dark:text-zinc-400 dark:hover:text-sky-300"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
