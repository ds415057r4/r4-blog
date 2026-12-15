import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_POSTS } from "@/lib/demo-posts";
import sitemap from "./sitemap";

describe("sitemap.ts", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://blog.example.com");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("includes static routes, demo posts, and demo series in demo mode", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain("https://blog.example.com");
    expect(urls).toContain("https://blog.example.com/series");
    expect(urls).toContain("https://blog.example.com/about");
    expect(urls).toContain("https://blog.example.com/series/demo-timeline");

    for (const post of DEMO_POSTS.filter((item) => item.status === "published")) {
      expect(urls).toContain(`https://blog.example.com/posts/${post.id}`);
    }

    const homeEntry = entries.find((entry) => entry.url === "https://blog.example.com");
    expect(homeEntry?.priority).toBe(1);
    expect(homeEntry?.changeFrequency).toBe("daily");
    expect(homeEntry?.lastModified).toBeInstanceOf(Date);
  });
});
