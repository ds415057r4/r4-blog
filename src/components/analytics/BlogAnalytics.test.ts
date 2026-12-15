import type { BeforeSendEvent } from "@vercel/analytics/next";
import { describe, expect, it } from "vitest";
import { filterAnalyticsEvent } from "./BlogAnalytics";

function makePageview(url: string): BeforeSendEvent {
  return { type: "pageview", url };
}

describe("filterAnalyticsEvent", () => {
  it.each([
    "/login",
    "/login?next=%2Fwrite",
    "https://r4-blog.vercel.app/login",
    "/write",
    "/write?seriesRoot=00000000-0000-4000-8000-000000000001",
    "/edit/00000000-0000-4000-8000-000000000001",
    "/series/new",
    "/series/00000000-0000-4000-8000-000000000001/edit",
  ])("drops private or admin route %s", (url) => {
    expect(filterAnalyticsEvent(makePageview(url))).toBeNull();
  });

  it.each([
    "/",
    "https://r4-blog.vercel.app/",
    "/about",
    "/series",
    "/series/00000000-0000-4000-8000-000000000001",
    "/posts/00000000-0000-4000-8000-000000000001",
  ])("keeps public route %s", (url) => {
    const event = makePageview(url);
    expect(filterAnalyticsEvent(event)).toBe(event);
  });
});
