import type { SourceType } from "@/types/post";

export interface TwitterUrlTarget {
  handle: string;
  tweetId: string;
  canonicalUrl: string;
}

export interface GitHubUrlTarget {
  kind: "repo" | "issue" | "pr";
  owner: string;
  repo: string;
  number: number | null;
  canonicalUrl: string;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{6,20}$/;
const RESERVED_GITHUB_OWNERS = new Set([
  "explore",
  "topics",
  "trending",
  "collections",
  "events",
  "sponsors",
  "settings",
  "notifications",
  "marketplace",
  "features",
  "enterprise",
  "pricing",
  "login",
  "signup",
  "join",
  "about",
  "search",
  "orgs",
  "users",
]);

function parseHttpUrl(rawUrl: string): URL | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url;
  } catch {
    return null;
  }
}

export function isSafeExternalHttpUrl(rawUrl: string): boolean {
  const url = parseHttpUrl(rawUrl);
  if (!url) return false;
  if (url.username || url.password) return false;

  const host = url.hostname.toLowerCase();
  if (!host) return false;

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]"
  ) {
    return false;
  }

  // Block private IPv4 ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return false;
    }
  }

  // Block IPv6 link-local / unique-local literals
  if (host.startsWith("[fe80:") || host.startsWith("[fc") || host.startsWith("[fd")) {
    return false;
  }

  return true;
}

export function detectSourceType(rawUrl: string): SourceType | null {
  const url = parseHttpUrl(rawUrl);
  if (!url) return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtu.be" ||
    host === "youtube-nocookie.com"
  ) {
    return "youtube";
  }

  if (
    host === "x.com" ||
    host === "twitter.com" ||
    host === "mobile.twitter.com" ||
    host === "fxtwitter.com" ||
    host === "vxtwitter.com"
  ) {
    return "twitter";
  }

  if (host === "github.com") {
    return "github";
  }

  return null;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const url = parseHttpUrl(rawUrl);
  if (!url) return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    const segments = url.pathname.split("/").filter(Boolean);
    if (url.pathname === "/watch") {
      candidate = url.searchParams.get("v");
    } else if (
      segments.length >= 2 &&
      (segments[0] === "shorts" ||
        segments[0] === "live" ||
        segments[0] === "embed" ||
        segments[0] === "v")
    ) {
      candidate = segments[1];
    }
  }

  if (candidate && YOUTUBE_ID_REGEX.test(candidate)) {
    return candidate;
  }
  return null;
}

export function extractTwitterTarget(rawUrl: string): TwitterUrlTarget | null {
  const url = parseHttpUrl(rawUrl);
  if (!url) return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (
    host !== "x.com" &&
    host !== "twitter.com" &&
    host !== "mobile.twitter.com" &&
    host !== "fxtwitter.com" &&
    host !== "vxtwitter.com"
  ) {
    return null;
  }

  const segments = url.pathname.split("/").filter(Boolean);
  // /{handle}/status/{tweetId} or /i/web/status/{tweetId}
  const statusIndex = segments.indexOf("status");
  if (statusIndex === -1 || statusIndex + 1 >= segments.length) {
    return null;
  }

  const tweetId = segments[statusIndex + 1];
  if (!/^\d{5,25}$/.test(tweetId)) {
    return null;
  }

  const rawHandle = statusIndex >= 1 ? segments[statusIndex - 1] : "i";
  const handle = rawHandle === "web" ? "i" : rawHandle.replace(/^@/, "");
  const canonicalUrl =
    handle === "i"
      ? `https://x.com/i/web/status/${tweetId}`
      : `https://x.com/${handle}/status/${tweetId}`;

  return { handle, tweetId, canonicalUrl };
}

export function extractGitHubTarget(rawUrl: string): GitHubUrlTarget | null {
  const url = parseHttpUrl(rawUrl);
  if (!url) return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host !== "github.com") return null;

  const segments = url.pathname.split("/").filter(Boolean);
  if (segments.length < 2) return null;

  const owner = segments[0];
  if (RESERVED_GITHUB_OWNERS.has(owner.toLowerCase())) {
    return null;
  }

  const repo = segments[1].replace(/\.git$/i, "");
  if (!owner || !repo) return null;

  if (segments.length >= 4 && segments[2] === "issues" && /^\d+$/.test(segments[3])) {
    const number = Number(segments[3]);
    return {
      kind: "issue",
      owner,
      repo,
      number,
      canonicalUrl: `https://github.com/${owner}/${repo}/issues/${number}`,
    };
  }

  if (segments.length >= 4 && segments[2] === "pull" && /^\d+$/.test(segments[3])) {
    const number = Number(segments[3]);
    return {
      kind: "pr",
      owner,
      repo,
      number,
      canonicalUrl: `https://github.com/${owner}/${repo}/pull/${number}`,
    };
  }

  return {
    kind: "repo",
    owner,
    repo,
    number: null,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}
