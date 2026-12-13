export type SourceType = "text" | "youtube" | "twitter" | "github" | "image";
export type PostStatus = "draft" | "published";
export type SeriesEpisodeFormat = "short" | "long";

export interface YouTubeMeta {
  videoId: string;
  title: string;
  channelName?: string;
  thumbnailUrl?: string;
}

export interface TwitterMeta {
  tweetId: string;
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  tweetText: string;
  createdAt?: string;
  mediaUrls?: string[];
}

export interface GitHubMeta {
  kind: "repo" | "issue" | "pr";
  owner: string;
  repo: string;
  title: string;
  description?: string;
  language?: string;
  stars?: number;
  state?: "open" | "closed" | "merged" | "deleted" | null;
  number?: number | null;
  avatarUrl?: string;
}

export type SourceMeta =
  | YouTubeMeta
  | TwitterMeta
  | GitHubMeta
  | Record<string, unknown>;

export interface Post {
  id: string;
  author_id: string;
  title: string | null;
  slug: string | null;
  content: string;
  source_type: SourceType;
  source_url: string | null;
  source_meta: SourceMeta;
  tags: string[];
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  series_format?: SeriesEpisodeFormat | null;
  series_references?: { id: string; title: string }[];
}

export interface PostFormPayload {
  title?: string | null;
  content: string;
  source_type: SourceType;
  source_url?: string | null;
  source_meta: SourceMeta;
  tags: string[];
  status: PostStatus;
}

export interface MetadataResponse {
  sourceType: SourceType;
  sourceUrl: string;
  sourceMeta: SourceMeta;
  partial: boolean;
  warning?: string;
}
