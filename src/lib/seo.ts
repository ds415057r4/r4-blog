import type { Metadata } from "next";
import { parseImagePost } from "@/lib/markdown/image-post";
import { getTimelinePreview } from "@/lib/markdown/timeline-preview";
import type { SeriesDetail } from "@/lib/series/model";
import { SITE_DESCRIPTION, toAbsoluteUrl } from "@/lib/site";
import { getPostImageUrl } from "@/lib/supabase/post-images";
import {
  asGitHubMeta,
  asTwitterMeta,
  asYouTubeMeta,
  getPostDisplayTitle,
} from "@/lib/utils";
import type { Post } from "@/types/post";

const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const MARKDOWN_IMAGE_PATTERN =
  /!\[([^\]]*)\]\(<?([^>\s)]+)>?(?:\s+["'][^"']*["'])?\)/g;

export function truncateGraphemes(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized || maxLength <= 0) return "";

  let length = 0;
  for (const segment of graphemeSegmenter.segment(normalized)) {
    if (length === maxLength) {
      return `${normalized.slice(0, segment.index).trimEnd()}…`;
    }
    length++;
  }

  return normalized;
}

function getSourceFallbackDescription(
  post: Pick<Post, "source_type" | "source_meta">
): string {
  if (post.source_type === "twitter") {
    return asTwitterMeta(post.source_meta)?.tweetText?.trim() ?? "";
  }
  if (post.source_type === "github") {
    const meta = asGitHubMeta(post.source_meta);
    if (!meta) return "";
    if (meta.description?.trim()) return meta.description.trim();
    if (meta.owner && meta.repo) return `${meta.owner}/${meta.repo}`;
    return meta.title.trim();
  }
  if (post.source_type === "youtube") {
    const meta = asYouTubeMeta(post.source_meta);
    if (!meta) return "";
    const channel = meta.channelName?.trim() ?? "";
    const title = meta.title.trim();
    if (channel && title) return `${channel} — ${title}`;
    return title || channel;
  }
  return "";
}

export function getPostDescription(
  post: Pick<Post, "content" | "source_type" | "source_meta">,
  maxLength = 160
): string {
  let candidate = "";

  if (post.source_type === "image") {
    const images = parseImagePost(post.content);
    const alts = images.map((image) => image.alt.trim()).filter(Boolean);
    if (alts.length > 0) {
      candidate = alts.join(" · ");
    } else if (images.length > 0) {
      candidate = `${images.length}장의 이미지가 담긴 게시물입니다.`;
    }
  } else {
    candidate = getTimelinePreview(post.content).replace(/\s+/g, " ").trim();
    if (!candidate) {
      candidate = getSourceFallbackDescription(post);
    }
  }

  return truncateGraphemes(candidate || SITE_DESCRIPTION, maxLength);
}

function isHttpUrl(raw: string | undefined): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getPostPreviewImage(
  post: Pick<Post, "title" | "content" | "source_type" | "source_meta">,
  siteUrl: string
): { url: string; alt: string } | null {
  const displayTitle = getPostDisplayTitle(post);

  if (post.source_type === "image") {
    const first = parseImagePost(post.content)[0];
    if (first) {
      return {
        url: toAbsoluteUrl(first.url, siteUrl),
        alt: first.alt.trim() || displayTitle,
      };
    }
  }

  if (post.source_type === "youtube") {
    const meta = asYouTubeMeta(post.source_meta);
    if (isHttpUrl(meta?.thumbnailUrl)) {
      return {
        url: meta.thumbnailUrl,
        alt: meta.title.trim() || displayTitle,
      };
    }
  }

  if (post.source_type === "twitter") {
    const meta = asTwitterMeta(post.source_meta);
    const mediaUrl = meta?.mediaUrls?.find((item) => isHttpUrl(item));
    if (mediaUrl) {
      return {
        url: mediaUrl,
        alt: displayTitle,
      };
    }
  }

  for (const match of post.content.matchAll(MARKDOWN_IMAGE_PATTERN)) {
    const alt = match[1]?.trim() || displayTitle;
    const rawUrl = match[2]?.trim() || "";
    const normalized = getPostImageUrl(rawUrl);
    if (normalized) {
      return {
        url: toAbsoluteUrl(normalized, siteUrl),
        alt,
      };
    }
    if (isHttpUrl(rawUrl)) {
      return {
        url: rawUrl,
        alt,
      };
    }
  }

  return null;
}

export function buildAlternates(
  canonicalPath: string,
  siteTitle: string
): Metadata["alternates"] {
  return {
    canonical: canonicalPath,
    types: {
      "application/rss+xml": [
        { url: "/rss.xml", title: `${siteTitle} RSS Feed` },
      ],
    },
  };
}

export function buildPageMetadata(options: {
  title?: string;
  description: string;
  canonicalPath: string;
  siteTitle: string;
}): Metadata {
  const { title, description, canonicalPath, siteTitle } = options;
  const fullTitle = title ? `${title} · ${siteTitle}` : siteTitle;

  return {
    ...(title ? { title } : {}),
    description,
    alternates: buildAlternates(canonicalPath, siteTitle),
    openGraph: {
      type: "website",
      locale: "ko_KR",
      siteName: siteTitle,
      title: fullTitle,
      description,
      url: canonicalPath,
    },
    twitter: {
      card: "summary",
      title: fullTitle,
      description,
    },
  };
}

export function buildPostMetadata(
  post: Post,
  siteTitle: string,
  siteUrl: string
): Metadata {
  const displayTitle = getPostDisplayTitle(post);
  if (post.status !== "published") {
    return {
      title: displayTitle,
      robots: { index: false, follow: false },
    };
  }

  const description = getPostDescription(post);
  const previewImage = getPostPreviewImage(post, siteUrl);
  const canonicalPath = `/posts/${post.id}`;

  return {
    title: displayTitle,
    description,
    alternates: buildAlternates(canonicalPath, siteTitle),
    openGraph: {
      type: "article",
      locale: "ko_KR",
      siteName: siteTitle,
      url: canonicalPath,
      title: displayTitle,
      description,
      publishedTime: post.published_at || post.created_at,
      modifiedTime: post.updated_at,
      tags: post.tags.length > 0 ? post.tags : undefined,
      images: previewImage ? [previewImage] : undefined,
    },
    twitter: {
      card: previewImage ? "summary_large_image" : "summary",
      title: displayTitle,
      description,
      images: previewImage ? [previewImage.url] : undefined,
    },
  };
}

export function buildSeriesMetadata(
  series: SeriesDetail,
  siteTitle: string
): Metadata {
  if (series.root?.status !== "published") {
    return {
      title: series.title,
      robots: { index: false, follow: false },
    };
  }

  const trimmedDescription = series.description.trim();
  const description = trimmedDescription
    ? truncateGraphemes(trimmedDescription, 160)
    : series.root
      ? `${series.root.title} 중심의 시리즈 · 총 ${series.posts.length}편`
      : `${series.title} 시리즈`;

  return buildPageMetadata({
    title: series.title,
    description,
    canonicalPath: `/series/${series.id}`,
    siteTitle,
  });
}
