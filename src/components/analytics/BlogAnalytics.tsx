"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

const IGNORED_PATH_PATTERNS = [
  /^\/(?:login|write|edit)(?:\/|$)/,
  /^\/series\/new(?:\/|$)/,
  /^\/series\/[^/]+\/edit(?:\/|$)/,
];

export function filterAnalyticsEvent(
  event: BeforeSendEvent
): BeforeSendEvent | null {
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
  return <Analytics beforeSend={filterAnalyticsEvent} />;
}
