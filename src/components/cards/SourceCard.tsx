import {
  asGitHubMeta,
  asTwitterMeta,
  asYouTubeMeta,
} from "@/lib/utils";
import type { Post, SourceMeta, SourceType } from "@/types/post";
import { GitHubCard } from "./GitHubCard";
import { TwitterCard } from "./TwitterCard";
import { YouTubeCard } from "./YouTubeCard";

interface SourceCardProps {
  sourceType: SourceType;
  sourceUrl?: string | null;
  sourceMeta: SourceMeta | Post["source_meta"];
  defaultYouTubeExpanded?: boolean;
}

export function SourceCard({
  sourceType,
  sourceUrl,
  sourceMeta,
  defaultYouTubeExpanded = false,
}: SourceCardProps) {
  if (sourceType === "youtube") {
    const meta = asYouTubeMeta(sourceMeta);
    if (!meta) return null;
    return (
      <YouTubeCard
        meta={meta}
        sourceUrl={sourceUrl}
        defaultExpanded={defaultYouTubeExpanded}
      />
    );
  }

  if (sourceType === "twitter") {
    const meta = asTwitterMeta(sourceMeta);
    if (!meta) return null;
    return <TwitterCard meta={meta} sourceUrl={sourceUrl} />;
  }

  if (sourceType === "github") {
    const meta = asGitHubMeta(sourceMeta);
    if (!meta) return null;
    return <GitHubCard meta={meta} sourceUrl={sourceUrl} />;
  }

  return null;
}
