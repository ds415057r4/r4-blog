import { FileText, Image } from "lucide-react";
import type { SourceType } from "@/types/post";
import { cn } from "@/lib/utils";

export const SOURCE_META_LABELS: Record<
  SourceType,
  { label: string; haloClass: string; badgeClass: string }
> = {
  image: {
    label: "이미지",
    haloClass: "from-sky-400/35 via-indigo-400/25 to-purple-400/35",
    badgeClass: "border-(--border-hairline) bg-(--bg-surface) text-(--text-secondary)",
  },
  text: {
    label: "글",
    haloClass: "from-sky-400/35 via-indigo-400/25 to-purple-400/35",
    badgeClass:
      "border-zinc-200 bg-zinc-100/80 text-zinc-700 dark:border-white/15 dark:bg-white/[0.06] dark:text-zinc-200",
  },
  youtube: {
    label: "YouTube",
    haloClass: "from-rose-500/45 via-amber-400/30 to-sky-400/30",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:border-rose-400/25 dark:bg-rose-500/15 dark:text-rose-300",
  },
  twitter: {
    label: "Twitter",
    haloClass: "from-sky-400/45 via-blue-500/35 to-purple-500/35",
    badgeClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-600 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300",
  },
  github: {
    label: "GitHub",
    haloClass: "from-emerald-400/35 via-sky-400/35 to-violet-500/35",
    badgeClass:
      "border-zinc-300/80 bg-zinc-100 text-zinc-800 dark:border-white/15 dark:bg-white/[0.07] dark:text-zinc-200",
  },
};

export function SourceSymbol({
  type,
  className,
}: {
  type: SourceType;
  className?: string;
}) {
  if (type === "image") return <Image aria-hidden="true" className={cn("size-4 shrink-0", className)} />;
  if (type === "youtube") {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={cn("h-4 w-4 shrink-0", className)}
      >
        <path
          fill="#FF0033"
          d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.52 3.55 12 3.55 12 3.55s-7.52 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.86.51 9.38.51 9.38.51s7.52 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8Z"
        />
        <path fill="#FFFFFF" d="M9.6 15.6V8.4l6.25 3.6-6.25 3.6Z" />
      </svg>
    );
  }

  if (type === "twitter") {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="currentColor"
        className={cn("h-3.5 w-3.5 shrink-0", className)}
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  if (type === "github") {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="currentColor"
        className={cn("h-4 w-4 shrink-0", className)}
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
        />
      </svg>
    );
  }

  return <FileText className={cn("h-3.5 w-3.5 shrink-0", className)} />;
}

export function SourceIconBadge({ type }: { type: SourceType }) {
  const cfg = SOURCE_META_LABELS[type];
  return (
    <span className="relative inline-flex items-center justify-center">
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-tr opacity-70 blur-sm",
          cfg.haloClass
        )}
      />
      <span
        className={cn(
          "relative inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md",
          cfg.badgeClass
        )}
      >
        <SourceSymbol type={type} />
      </span>
    </span>
  );
}
