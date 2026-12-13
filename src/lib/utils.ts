import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type {
  GitHubMeta,
  Post,
  TwitterMeta,
  YouTubeMeta,
} from "@/types/post";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

export function formatDateTime(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}.${m}.${d} ${hh}:${mm}`;
}

export function formatDateGroupLabel(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatStars(stars?: number | null): string {
  if (typeof stars !== "number" || Number.isNaN(stars)) return "0";
  if (stars >= 1000) {
    const val = (stars / 1000).toFixed(stars >= 10000 ? 0 : 1);
    return `${val.replace(/\.0$/, "")}k`;
  }
  return String(stars);
}

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function getPostDisplayTitle(
  post: Pick<Post, "title" | "source_type" | "source_meta" | "content">
): string {
  const explicit = post.title?.trim();
  if (explicit) return explicit;
  if (post.source_type === "image") return "이미지 게시물";

  const meta = post.source_meta as Record<string, unknown> | undefined;
  if (post.source_type === "youtube" && meta && typeof meta.title === "string" && meta.title.trim()) {
    return meta.title.trim();
  }
  if (post.source_type === "twitter" && meta) {
    const handle =
      typeof meta.authorHandle === "string" && meta.authorHandle.trim()
        ? `@${meta.authorHandle.replace(/^@/, "")}`
        : "";
    const tweetText =
      typeof meta.tweetText === "string" ? meta.tweetText.trim() : "";
    if (tweetText) {
      const preview = tweetText.length > 52 ? `${tweetText.slice(0, 52)}...` : tweetText;
      return handle ? `${handle}: ${preview}` : preview;
    }
    if (handle) return `${handle}의 트윗 노트`;
  }
  if (post.source_type === "github" && meta) {
    const title = typeof meta.title === "string" ? meta.title.trim() : "";
    if (title) return title;
    const owner = typeof meta.owner === "string" ? meta.owner : "";
    const repo = typeof meta.repo === "string" ? meta.repo : "";
    if (owner && repo) return `${owner}/${repo}`;
  }

  const firstLine = post.content
    .split("\n")
    .map((line) => line.replace(/^#+\s*/, "").trim())
    .find(Boolean);

  if (firstLine) {
    return firstLine.length > 60 ? `${firstLine.slice(0, 60)}...` : firstLine;
  }

  return "제목 없는 기록";
}

export function asYouTubeMeta(meta: unknown): YouTubeMeta | null {
  if (!meta || typeof meta !== "object") return null;
  const m = meta as Record<string, unknown>;
  if (typeof m.videoId !== "string" && typeof m.title !== "string") return null;
  return {
    videoId: typeof m.videoId === "string" ? m.videoId : "",
    title: typeof m.title === "string" ? m.title : "",
    channelName: typeof m.channelName === "string" ? m.channelName : undefined,
    thumbnailUrl: typeof m.thumbnailUrl === "string" ? m.thumbnailUrl : undefined,
  };
}

export function asTwitterMeta(meta: unknown): TwitterMeta | null {
  if (!meta || typeof meta !== "object") return null;
  const m = meta as Record<string, unknown>;
  if (
    typeof m.tweetText !== "string" &&
    typeof m.authorName !== "string" &&
    typeof m.authorHandle !== "string"
  ) {
    return null;
  }
  return {
    tweetId: typeof m.tweetId === "string" ? m.tweetId : "",
    authorName: typeof m.authorName === "string" ? m.authorName : "",
    authorHandle: typeof m.authorHandle === "string" ? m.authorHandle : "",
    authorAvatarUrl:
      typeof m.authorAvatarUrl === "string" ? m.authorAvatarUrl : undefined,
    tweetText: typeof m.tweetText === "string" ? m.tweetText : "",
    createdAt: typeof m.createdAt === "string" ? m.createdAt : undefined,
    mediaUrls: Array.isArray(m.mediaUrls)
      ? m.mediaUrls.filter((item): item is string => typeof item === "string")
      : undefined,
  };
}

export function asGitHubMeta(meta: unknown): GitHubMeta | null {
  if (!meta || typeof meta !== "object") return null;
  const m = meta as Record<string, unknown>;
  if (typeof m.owner !== "string" && typeof m.repo !== "string" && typeof m.title !== "string") {
    return null;
  }
  const kind =
    m.kind === "issue" || m.kind === "pr" || m.kind === "repo"
      ? m.kind
      : "repo";
  const state =
    m.state === "open" ||
    m.state === "closed" ||
    m.state === "merged" ||
    m.state === "deleted"
      ? m.state
      : null;

  return {
    kind,
    owner: typeof m.owner === "string" ? m.owner : "",
    repo: typeof m.repo === "string" ? m.repo : "",
    title: typeof m.title === "string" ? m.title : "",
    description: typeof m.description === "string" ? m.description : undefined,
    language: typeof m.language === "string" ? m.language : undefined,
    stars: typeof m.stars === "number" ? m.stars : undefined,
    state,
    number: typeof m.number === "number" ? m.number : null,
    avatarUrl: typeof m.avatarUrl === "string" ? m.avatarUrl : undefined,
  };
}
