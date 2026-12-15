import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as postsModule from "@/lib/posts";
import { GET } from "./route";

describe("GET /rss.xml", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    vi.stubEnv("VERCEL_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_TITLE", "");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("returns RSS 2.0 XML in demo mode with request origin fallback", async () => {
    const response = await GET(new Request("https://demo.example.com/rss.xml"));
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/rss+xml; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=0, s-maxage=600, stale-while-revalidate=3600"
    );
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(body).toContain("<title>가소성 — Blog</title>");
    expect(body).toContain('<atom:link href="https://demo.example.com/rss.xml"');
    expect(body).toContain("https://demo.example.com/posts/demo-long-architecture");
  });

  it("returns 503 with no-store when feed querying fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(postsModule, "getPublishedPostsForFeed").mockRejectedValueOnce(
      new Error("DB connection failed")
    );

    const response = await GET(new Request("https://demo.example.com/rss.xml"));
    expect(response.status).toBe(503);
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
