import {
  CircleCheck,
  CircleDot,
  CircleSlash,
  ExternalLink,
  GitMerge,
  GitPullRequest,
  GitPullRequestClosed,
} from "lucide-react";
import type { GitHubMeta } from "@/types/post";
import { SourceSymbol } from "./SourceIcon";

interface GitHubCardProps {
  meta: GitHubMeta;
  sourceUrl?: string | null;
}

function GitHubKindSymbol({
  kind,
  state,
  number,
}: {
  kind?: GitHubMeta["kind"];
  state?: GitHubMeta["state"];
  number?: GitHubMeta["number"];
}) {
  if (kind === "repo" || (!kind && !state && !number)) {
    return (
      <span
        role="img"
        title="GitHub Repository"
        aria-label="GitHub Repository"
        className="flex shrink-0 items-center text-zinc-900 dark:text-zinc-100"
      >
        <SourceSymbol type="github" className="h-5 w-5" />
      </span>
    );
  }

  if (kind === "issue") {
    if (state === "deleted") {
      return (
        <span
          title="Deleted"
          className="flex shrink-0 items-center text-rose-500 dark:text-rose-400"
        >
          <CircleSlash className="h-5 w-5" aria-label="Deleted" />
        </span>
      );
    }

    if (state === "closed") {
      return (
        <span
          title="Closed"
          className="flex shrink-0 items-center text-purple-500 dark:text-purple-400"
        >
          <CircleCheck className="h-5 w-5" aria-label="Closed" />
        </span>
      );
    }

    return (
      <span
        title="Open Issue"
        className="flex shrink-0 items-center text-emerald-500 dark:text-emerald-400"
      >
        <CircleDot className="h-5 w-5" aria-label="Open Issue" />
      </span>
    );
  }

  if (state === "merged") {
    return (
      <span
        title="Merged"
        className="flex shrink-0 items-center text-purple-500 dark:text-purple-400"
      >
        <GitMerge className="h-5 w-5" aria-label="Merged" />
      </span>
    );
  }

  if (state === "closed" || state === "deleted") {
    return (
      <span
        title="Deleted"
        className="flex shrink-0 items-center text-rose-500 dark:text-rose-400"
      >
        <GitPullRequestClosed className="h-5 w-5" aria-label="Deleted" />
      </span>
    );
  }

  return (
    <span
      title="PR 올라옴"
      className="flex shrink-0 items-center text-emerald-500 dark:text-emerald-400"
    >
      <GitPullRequest className="h-5 w-5" aria-label="PR 올라옴" />
    </span>
  );
}

export function GitHubCard({ meta, sourceUrl }: GitHubCardProps) {
  const repoFull =
    meta.owner && meta.repo ? `${meta.owner}/${meta.repo}` : meta.title;
  const url =
    sourceUrl ||
    (meta.owner && meta.repo
      ? `https://github.com/${meta.owner}/${meta.repo}`
      : "");
  const primaryTitle = meta.title || repoFull;
  const subLabel = repoFull
    ? `${repoFull}${meta.number ? `#${meta.number}` : ""}`
    : "";

  return (
    <div className="group/gh print-avoid-break">
      <div className="flex min-h-[40px] items-center gap-3">
        <GitHubKindSymbol
          kind={meta.kind}
          state={meta.state}
          number={meta.number}
        />

        <div className="min-w-0 flex-1">
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub에서 열기"
              className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium leading-5 text-zinc-900 transition-colors hover:text-sky-600 dark:text-zinc-100 dark:hover:text-sky-300"
            >
              <span className="truncate">{primaryTitle}</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover/gh:opacity-70 print:hidden" />
            </a>
          ) : (
            <p className="truncate text-sm font-medium leading-5 text-zinc-900 dark:text-zinc-100">
              {primaryTitle}
            </p>
          )}

          {subLabel && (subLabel !== primaryTitle || Boolean(meta.number)) && (
            <p className="truncate font-mono text-xs leading-5 text-zinc-500 dark:text-zinc-400">
              {subLabel}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
