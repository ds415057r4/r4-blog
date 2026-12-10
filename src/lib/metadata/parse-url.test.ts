import { describe, expect, it } from "vitest";
import {
  detectSourceType,
  extractGitHubTarget,
  extractTwitterTarget,
  extractYouTubeVideoId,
  isSafeExternalHttpUrl,
} from "./parse-url";

describe("URL metadata parsers", () => {
  it("detects YouTube, Twitter/X, and GitHub URLs accurately", () => {
    expect(detectSourceType("https://www.youtube.com/watch?v=M7lc1UVf-VE")).toBe(
      "youtube"
    );
    expect(detectSourceType("https://youtu.be/M7lc1UVf-VE")).toBe("youtube");
    expect(detectSourceType("https://x.com/enbraining/status/1234567890")).toBe(
      "twitter"
    );
    expect(
      detectSourceType("https://twitter.com/jack/status/20")
    ).toBe("twitter");
    expect(detectSourceType("https://github.com/vercel/next.js")).toBe("github");
    expect(detectSourceType("https://example.com/article")).toBeNull();
  });

  it("extracts YouTube video IDs from watch, short, shorts, live, and embed URLs", () => {
    expect(
      extractYouTubeVideoId("https://www.youtube.com/watch?v=M7lc1UVf-VE&t=42s")
    ).toBe("M7lc1UVf-VE");
    expect(extractYouTubeVideoId("https://youtu.be/dQw4w9WgXcQ?si=abc")).toBe(
      "dQw4w9WgXcQ"
    );
    expect(
      extractYouTubeVideoId("https://www.youtube.com/shorts/abcDEF12345")
    ).toBe("abcDEF12345");
    expect(
      extractYouTubeVideoId("https://www.youtube.com/live/xyz_9876543")
    ).toBe("xyz_9876543");
    expect(extractYouTubeVideoId("https://www.youtube.com/channel/UC123")).toBeNull();
  });

  it("extracts Twitter/X handle, tweetId, and canonical URL", () => {
    expect(
      extractTwitterTarget("https://twitter.com/vercel/status/1860000000000000000?s=20")
    ).toEqual({
      handle: "vercel",
      tweetId: "1860000000000000000",
      canonicalUrl: "https://x.com/vercel/status/1860000000000000000",
    });

    expect(
      extractTwitterTarget("https://x.com/i/web/status/1860000000000000000")
    ).toEqual({
      handle: "i",
      tweetId: "1860000000000000000",
      canonicalUrl: "https://x.com/i/web/status/1860000000000000000",
    });

    expect(extractTwitterTarget("https://x.com/vercel")).toBeNull();
  });

  it("extracts GitHub repo, issue, and PR targets", () => {
    expect(extractGitHubTarget("https://github.com/vercel/next.js.git")).toEqual({
      kind: "repo",
      owner: "vercel",
      repo: "next.js",
      number: null,
      canonicalUrl: "https://github.com/vercel/next.js",
    });

    expect(
      extractGitHubTarget("https://github.com/vercel/next.js/issues/70001")
    ).toEqual({
      kind: "issue",
      owner: "vercel",
      repo: "next.js",
      number: 70001,
      canonicalUrl: "https://github.com/vercel/next.js/issues/70001",
    });

    expect(
      extractGitHubTarget("https://github.com/tailwindlabs/tailwindcss/pull/15000")
    ).toEqual({
      kind: "pr",
      owner: "tailwindlabs",
      repo: "tailwindcss",
      number: 15000,
      canonicalUrl: "https://github.com/tailwindlabs/tailwindcss/pull/15000",
    });

    expect(extractGitHubTarget("https://github.com/settings/profile")).toBeNull();
  });

  it("blocks SSRF private/local/credentialed URLs and allows public HTTPS URLs", () => {
    expect(isSafeExternalHttpUrl("https://www.youtube.com/watch?v=M7lc1UVf-VE")).toBe(
      true
    );
    expect(isSafeExternalHttpUrl("http://localhost:3000")).toBe(false);
    expect(isSafeExternalHttpUrl("http://127.0.0.1:8080/test")).toBe(false);
    expect(isSafeExternalHttpUrl("http://169.254.169.254/latest/meta-data")).toBe(
      false
    );
    expect(isSafeExternalHttpUrl("http://192.168.0.1/")).toBe(false);
    expect(isSafeExternalHttpUrl("https://user:pass@github.com/a/b")).toBe(false);
    expect(isSafeExternalHttpUrl("javascript:alert(1)")).toBe(false);
  });
});
