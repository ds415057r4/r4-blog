"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const IGNORED_PATH_PATTERNS = [
  /^\/(?:login|write|edit)(?:\/|$)/,
  /^\/series\/new(?:\/|$)/,
  /^\/series\/[^/]+\/edit(?:\/|$)/,
];

export function filterAnalyticsEvent<T extends { url: string }>(
  event: T
): T | null {
  let pathname: string;
  try {
    pathname = new URL(event.url, "http://localhost").pathname;
  } catch {
    return null;
  }

  if (IGNORED_PATH_PATTERNS.some((pattern) => pattern.test(pathname))) {
    return null;
  }

  return event;
}

export function BlogAnalytics() {
  return (
    <>
      <Analytics beforeSend={filterAnalyticsEvent} />
      <SpeedInsights beforeSend={filterAnalyticsEvent} />
    </>
  );
}
