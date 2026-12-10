export type SourceType = "text" | "youtube" | "twitter" | "github";
export type DisplayMode = "short" | "long";
export type PostStatus = "draft" | "published";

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
  display_mode: DisplayMode;
  tags: string[];
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  reading_minutes?: number;
}

export interface PostFormPayload {
  title?: string | null;
  content: string;
  source_type: SourceType;
  source_url?: string | null;
  source_meta: SourceMeta;
  display_mode: DisplayMode;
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
