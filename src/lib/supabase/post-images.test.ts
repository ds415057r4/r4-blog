import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPostImageObjectPath, getPostImageUrl, resolveExportedPostImages } from "./post-images";

const owner = "00000000-0000-4000-8000-000000000001";
const path = `${owner}/123-example.png`;
const appUrl = `/api/post-images/${path}`;
const legacyUrl = `https://project.example/storage/v1/object/public/post-images/${path}`;

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.example");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
});

afterEach(() => vi.unstubAllEnvs());

describe("post image URLs", () => {
  it("serves new and legacy image links through the same app route", () => {
    expect(getPostImageUrl(appUrl)).toBe(appUrl);
    expect(getPostImageUrl(legacyUrl)).toBe(appUrl);
    expect(getPostImageUrl(legacyUrl.replace("project.example", "other.example"))).toBeNull();
    expect(getPostImageUrl(`https://other.example${appUrl}`)).toBeNull();
  });

  it("rejects paths outside the uploader's object folder", () => {
    expect(getPostImageObjectPath(owner, "../123-example.png")).toBeNull();
    expect(getPostImageObjectPath(owner, "%2F123-example.png")).toBeNull();
    expect(getPostImageUrl(`${appUrl}/`)).toBeNull();
  });

  it("exports portable app URLs for managed images and preserves external ones", () => {
    const external = "https://other.example/cat.png";
    const markdown = `![new](${appUrl})\n![old](${legacyUrl})\n![cat](${external})`;
    const absoluteUrl = `https://blog.example${appUrl}`;
    expect(resolveExportedPostImages(markdown, "https://blog.example")).toBe(
      `![new](${absoluteUrl})\n![old](${absoluteUrl})\n![cat](${external})`
    );
  });
});
