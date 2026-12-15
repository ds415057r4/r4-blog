export const SITE_DESCRIPTION =
  "YouTube, Twitter(X), GitHub 등 다양한 출처의 생각과 장문 글을 시간순으로 기록하는 멀티소스 타임라인 블로그";

function normalizeHttpUrl(raw: string | undefined, allowImplicitHttps: boolean): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  if (!hasScheme && !allowImplicitHttps) {
    return null;
  }

  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return cleanPath ? `${parsed.origin}${cleanPath}` : parsed.origin;
  } catch {
    return null;
  }
}

export function getConfiguredSiteUrl(): string | null {
  const candidates: Array<{ value: string | undefined; allowImplicitHttps: boolean }> = [
    { value: process.env.NEXT_PUBLIC_SITE_URL, allowImplicitHttps: false },
    { value: process.env.SITE_URL, allowImplicitHttps: false },
    { value: process.env.VERCEL_PROJECT_PRODUCTION_URL, allowImplicitHttps: true },
    { value: process.env.VERCEL_URL, allowImplicitHttps: true },
  ];

  for (const candidate of candidates) {
    const normalized = normalizeHttpUrl(candidate.value, candidate.allowImplicitHttps);
    if (normalized) return normalized;
  }

  return null;
}

export function getSiteUrl(fallbackOrigin?: string): string {
  const configured = getConfiguredSiteUrl();
  if (configured) return configured;

  const fallback = normalizeHttpUrl(fallbackOrigin, false);
  if (fallback) {
    return new URL(fallback).origin;
  }

  return "http://localhost:3000";
}

export function toAbsoluteUrl(pathOrUrl: string, siteUrl = getSiteUrl()): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    try {
      return new URL(pathOrUrl).toString();
    } catch {
      // Fall through to relative handling if malformed
    }
  }

  const cleanBase = siteUrl.replace(/\/+$/, "");
  const relative = pathOrUrl.replace(/^\/+/, "");
  return relative ? `${cleanBase}/${relative}` : cleanBase;
}
