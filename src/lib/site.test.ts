import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getConfiguredSiteUrl, getSiteUrl, toAbsoluteUrl } from "./site";

function clearSiteUrlEnvs() {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  vi.stubEnv("SITE_URL", "");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
  vi.stubEnv("VERCEL_URL", "");
}

describe("site URL helpers", () => {
  beforeEach(() => {
    clearSiteUrlEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prioritizes configured site URL environment variables in order", () => {
    vi.stubEnv("VERCEL_URL", "preview.vercel.app");
    expect(getConfiguredSiteUrl()).toBe("https://preview.vercel.app");

    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "prod.example.com/");
    expect(getConfiguredSiteUrl()).toBe("https://prod.example.com");

    vi.stubEnv("SITE_URL", "https://site.example.com/blog/");
    expect(getConfiguredSiteUrl()).toBe("https://site.example.com/blog");

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://public.example.com///");
    expect(getConfiguredSiteUrl()).toBe("https://public.example.com");
  });

  it("ignores invalid URLs and requires explicit scheme for NEXT_PUBLIC_SITE_URL and SITE_URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "no-scheme.example.com");
    vi.stubEnv("SITE_URL", "ftp://files.example.com");
    vi.stubEnv("VERCEL_URL", "http://localhost:4123");
    expect(getConfiguredSiteUrl()).toBe("http://localhost:4123");

    vi.stubEnv("VERCEL_URL", "not a valid url");
    expect(getConfiguredSiteUrl()).toBeNull();
  });

  it("falls back to request origin or localhost:3000 when env vars are unset", () => {
    expect(getSiteUrl()).toBe("http://localhost:3000");
    expect(getSiteUrl("https://blog.example.org/posts/1")).toBe("https://blog.example.org");
    expect(getSiteUrl("invalid-origin")).toBe("http://localhost:3000");

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://configured.example.com");
    expect(getSiteUrl("https://ignored.example.com")).toBe("https://configured.example.com");
  });

  it("composes absolute URLs cleanly without duplicate slashes", () => {
    expect(toAbsoluteUrl("/", "https://blog.example.com/")).toBe("https://blog.example.com");
    expect(toAbsoluteUrl("/rss.xml", "https://blog.example.com/")).toBe(
      "https://blog.example.com/rss.xml"
    );
    expect(toAbsoluteUrl("posts/123", "https://blog.example.com/sub")).toBe(
      "https://blog.example.com/sub/posts/123"
    );
    expect(toAbsoluteUrl("https://cdn.example.com/img.png", "https://blog.example.com")).toBe(
      "https://cdn.example.com/img.png"
    );
  });
});
