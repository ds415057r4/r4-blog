import type {
  GitHubMeta,
  MetadataResponse,
  SourceType,
  TwitterMeta,
  YouTubeMeta,
} from "@/types/post";
import {
  detectSourceType,
  extractGitHubTarget,
  extractTwitterTarget,
  extractYouTubeVideoId,
} from "./parse-url";

const FETCH_TIMEOUT_MS = 7000;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTwitterOEmbedHtml(html: string): string {
  // Extract inner text of the first <p ...>...</p> inside blockquote if present
  const pMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const raw = pMatch ? pMatch[1] : html;
  return decodeHtmlEntities(
    raw
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+\n/g, "\n")
      .trim()
  );
}

async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "kdh-blog-metadata-fetcher/1.0",
      ...headers,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function fetchYouTubeMetadata(rawUrl: string): Promise<MetadataResponse> {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) {
    throw new Error("유효한 YouTube 영상 URL이 아닙니다.");
  }

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const fallbackThumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  try {
    const data = await fetchJson<{
      title?: string;
      author_name?: string;
      thumbnail_url?: string;
    }>(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`
    );

    const meta: YouTubeMeta = {
      videoId,
      title: data.title?.trim() || "",
      channelName: data.author_name?.trim() || undefined,
      thumbnailUrl: data.thumbnail_url || fallbackThumb,
    };

    return {
      sourceType: "youtube",
      sourceUrl: canonicalUrl,
      sourceMeta: meta,
      partial: !meta.title,
      warning: meta.title
        ? undefined
        : "영상 제목을 가져오지 못했습니다. 직접 입력해 주세요.",
    };
  } catch {
    return {
      sourceType: "youtube",
      sourceUrl: canonicalUrl,
      sourceMeta: {
        videoId,
        title: "",
        channelName: "",
        thumbnailUrl: fallbackThumb,
      } satisfies YouTubeMeta,
      partial: true,
      warning:
        "YouTube 메타데이터 자동 조회에 실패했습니다. 아래 편집란에서 영상 제목을 직접 입력해 주세요.",
    };
  }
}

async function fetchTwitterMetadata(rawUrl: string): Promise<MetadataResponse> {
  const target = extractTwitterTarget(rawUrl);
  if (!target) {
    throw new Error("유효한 Twitter(X) 게시물 URL이 아닙니다.");
  }

  const { handle, tweetId, canonicalUrl } = target;

  // 1. Primary: FxTwitter API (provides avatar, handle, full text, media)
  try {
    const fx = await fetchJson<{
      tweet?: {
        id?: string;
        text?: string;
        created_at?: string;
        author?: {
          name?: string;
          screen_name?: string;
          avatar_url?: string;
        };
        media?: {
          photos?: Array<{ url?: string }>;
        };
      };
    }>(`https://api.fxtwitter.com/${encodeURIComponent(handle)}/status/${tweetId}`, {
      Accept: "application/json",
    });

    if (fx.tweet) {
      const mediaUrls =
        fx.tweet.media?.photos
          ?.map((p) => p.url)
          .filter((u): u is string => Boolean(u)) ?? [];
      const meta: TwitterMeta = {
        tweetId: fx.tweet.id || tweetId,
        authorName: fx.tweet.author?.name || handle,
        authorHandle:
          fx.tweet.author?.screen_name || (handle === "i" ? "" : handle),
        authorAvatarUrl: fx.tweet.author?.avatar_url,
        tweetText: fx.tweet.text || "",
        createdAt: fx.tweet.created_at,
        ...(mediaUrls.length > 0 ? { mediaUrls } : {}),
      };
      return {
        sourceType: "twitter",
        sourceUrl: canonicalUrl,
        sourceMeta: meta,
        partial: !meta.tweetText,
      };
    }
  } catch {
    // Fall through to Syndication
  }

  // 2. Fallback: Twitter Syndication API
  try {
    const syn = await fetchJson<{
      id_str?: string;
      text?: string;
      created_at?: string;
      user?: {
        name?: string;
        screen_name?: string;
        profile_image_url_https?: string;
      };
      mediaDetails?: Array<{ media_url_https?: string }>;
    }>(
      `https://cdn.syndication.twimg.com/tweet-result?id=${tweetId}&token=a`
    );

    if (syn.text || syn.user) {
      const mediaUrls =
        syn.mediaDetails
          ?.map((m) => m.media_url_https)
          .filter((u): u is string => Boolean(u)) ?? [];
      const meta: TwitterMeta = {
        tweetId: syn.id_str || tweetId,
        authorName: syn.user?.name || handle,
        authorHandle: syn.user?.screen_name || (handle === "i" ? "" : handle),
        authorAvatarUrl: syn.user?.profile_image_url_https?.replace(
          "_normal.",
          "_200x200."
        ),
        tweetText: syn.text || "",
        createdAt: syn.created_at,
        ...(mediaUrls.length > 0 ? { mediaUrls } : {}),
      };
      return {
        sourceType: "twitter",
        sourceUrl: canonicalUrl,
        sourceMeta: meta,
        partial: !meta.tweetText || !meta.authorAvatarUrl,
      };
    }
  } catch {
    // Fall through to official oEmbed
  }

  // 3. Fallback: Official X/Twitter oEmbed (no avatar URL, extract author + text)
  try {
    const oembed = await fetchJson<{
      author_name?: string;
      author_url?: string;
      html?: string;
    }>(
      `https://publish.twitter.com/oembed?url=${encodeURIComponent(canonicalUrl)}&omit_script=true`
    );

    const parsedHandle =
      oembed.author_url?.split("/").filter(Boolean).pop() ||
      (handle === "i" ? "" : handle);
    const tweetText = oembed.html ? stripTwitterOEmbedHtml(oembed.html) : "";

    const meta: TwitterMeta = {
      tweetId,
      authorName: oembed.author_name || parsedHandle,
      authorHandle: parsedHandle,
      authorAvatarUrl: "",
      tweetText,
    };

    return {
      sourceType: "twitter",
      sourceUrl: canonicalUrl,
      sourceMeta: meta,
      partial: true,
      warning:
        "트윗 프로필 사진은 공식 API 제한으로 가져오지 못했습니다. 필요 시 직접 입력해 주세요.",
    };
  } catch {
    return {
      sourceType: "twitter",
      sourceUrl: canonicalUrl,
      sourceMeta: {
        tweetId,
        authorName: "",
        authorHandle: handle === "i" ? "" : handle,
        authorAvatarUrl: "",
        tweetText: "",
      } satisfies TwitterMeta,
      partial: true,
      warning:
        "트윗 메타데이터 자동 조회에 실패했습니다. 작성자와 본문을 직접 입력해 주세요.",
    };
  }
}

async function fetchGitHubMetadata(rawUrl: string): Promise<MetadataResponse> {
  const target = extractGitHubTarget(rawUrl);
  if (!target) {
    throw new Error("유효한 GitHub URL이 아닙니다.");
  }

  const { kind, owner, repo, number, canonicalUrl } = target;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (process.env.GITHUB_TOKEN?.trim()) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }

  try {
    const repoData = await fetchJson<{
      full_name?: string;
      description?: string | null;
      language?: string | null;
      stargazers_count?: number;
      owner?: { avatar_url?: string };
    }>(`https://api.github.com/repos/${owner}/${repo}`, headers);

    if (kind === "repo") {
      const meta: GitHubMeta = {
        kind: "repo",
        owner,
        repo,
        title: repoData.full_name || `${owner}/${repo}`,
        description: repoData.description || undefined,
        language: repoData.language || undefined,
        stars: repoData.stargazers_count ?? 0,
        state: null,
        number: null,
        avatarUrl: repoData.owner?.avatar_url,
      };
      return {
        sourceType: "github",
        sourceUrl: canonicalUrl,
        sourceMeta: meta,
        partial: false,
      };
    }

    const endpoint =
      kind === "pr"
        ? `https://api.github.com/repos/${owner}/${repo}/pulls/${number}`
        : `https://api.github.com/repos/${owner}/${repo}/issues/${number}`;

    const itemData = await fetchJson<{
      title?: string;
      body?: string | null;
      state?: string;
      merged?: boolean;
      user?: { avatar_url?: string };
    }>(endpoint, headers);

    const resolvedState: GitHubMeta["state"] =
      kind === "pr" && itemData.merged
        ? "merged"
        : itemData.state === "closed"
          ? "closed"
          : "open";

    const meta: GitHubMeta = {
      kind,
      owner,
      repo,
      title: itemData.title || `${owner}/${repo}#${number}`,
      description:
        itemData.body?.replace(/\s+/g, " ").trim().slice(0, 180) ||
        repoData.description ||
        undefined,
      language: repoData.language || undefined,
      stars: repoData.stargazers_count,
      state: resolvedState,
      number,
      avatarUrl: itemData.user?.avatar_url || repoData.owner?.avatar_url,
    };

    return {
      sourceType: "github",
      sourceUrl: canonicalUrl,
      sourceMeta: meta,
      partial: false,
    };
  } catch {
    return {
      sourceType: "github",
      sourceUrl: canonicalUrl,
      sourceMeta: {
        kind,
        owner,
        repo,
        title: number ? `${owner}/${repo}#${number}` : `${owner}/${repo}`,
        description: "",
        state: kind === "repo" ? null : "open",
        number,
      } satisfies GitHubMeta,
      partial: true,
      warning:
        "GitHub API 조회에 실패했습니다(비공개 저장소 또는 Rate Limit). 아래 편집란에서 직접 보정해 주세요.",
    };
  }
}

export async function fetchSourceMetadata(
  rawUrl: string,
  preferredType?: SourceType
): Promise<MetadataResponse> {
  const detected = detectSourceType(rawUrl);
  const sourceType =
    detected ?? (preferredType && preferredType !== "text" ? preferredType : null);

  if (!sourceType) {
    throw new Error(
      "지원하지 않는 출처 URL입니다. YouTube, Twitter(X), GitHub URL을 입력해 주세요."
    );
  }

  switch (sourceType) {
    case "youtube":
      return fetchYouTubeMetadata(rawUrl);
    case "twitter":
      return fetchTwitterMetadata(rawUrl);
    case "github":
      return fetchGitHubMetadata(rawUrl);
    default:
      throw new Error("일반 글은 URL 메타데이터 조회가 필요하지 않습니다.");
  }
}
