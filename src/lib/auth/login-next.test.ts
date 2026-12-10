import { describe, expect, it, vi } from "vitest";
import { isOwnerUser } from "../supabase/config";
import { getLoginNextPath } from "./login-next";

describe("isOwnerUser", () => {
  it("requires a configured owner and a matching email", () => {
    try {
      vi.stubEnv("OWNER_EMAIL", "  ");
      expect(isOwnerUser({ email: "reader@example.com" })).toBe(false);
      vi.stubEnv("OWNER_EMAIL", "  AUTHOR@example.com  ");
      expect(isOwnerUser({ email: "author@example.com" })).toBe(true);
      expect(isOwnerUser({ email: "reader@example.com" })).toBe(false);
      expect(isOwnerUser(null)).toBe(false);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("getLoginNextPath", () => {
  it("keeps the path, query, and fragment of an internal destination", () => {
    expect(getLoginNextPath("/edit/123?view=source#title")).toBe("/edit/123?view=source#title");
  });

  it.each([
    null, ["/write", "/edit/123"], "https://example.org", "//example.org",
    "/\\example.org", "/%2fexample.org", "/.%2e//example.org", "/\texample.org",
  ])("falls back to the home page for %j", (path) => {
    expect(getLoginNextPath(path)).toBe("/");
  });
});
