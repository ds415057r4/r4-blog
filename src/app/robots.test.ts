import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import robots from "./robots";

describe("robots.ts", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://blog.example.com");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("exposes crawl rules and absolute sitemap URL", () => {
    expect(robots()).toEqual({
      rules: {
        userAgent: "*",
        allow: ["/", "/api/post-images/"],
        disallow: [
          "/login",
          "/write",
          "/edit/",
          "/series/new",
          "/series/*/edit",
          "/api/",
        ],
      },
      sitemap: "https://blog.example.com/sitemap.xml",
    });
  });
});
