import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GET } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: vi.fn() }));

const owner = "00000000-0000-4000-8000-000000000001";
const filename = "123-example.png";
const request = new Request(`https://blog.example/api/post-images/${owner}/${filename}`);
const params = Promise.resolve({ owner, filename });
const fetchStorage = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.example");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
  vi.stubGlobal("fetch", fetchStorage);
  fetchStorage.mockReset();
  vi.mocked(createServerSupabaseClient).mockResolvedValue({
    auth: { getSession: async () => ({ data: { session: null } }) },
  } as unknown as NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("post image delivery", () => {
  it("streams an authorized image from private storage without caching", async () => {
    fetchStorage.mockResolvedValue(new Response("image-data", {
      headers: { "Content-Type": "image/png" },
    }));

    const response = await GET(request, { params });

    expect(fetchStorage).toHaveBeenCalledWith(
      new URL(`https://project.example/storage/v1/object/authenticated/post-images/${owner}/${filename}`),
      expect.objectContaining({
        headers: { apikey: "public-test-key", Authorization: "Bearer public-test-key" },
        cache: "no-store",
        redirect: "error",
      })
    );
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Content-Security-Policy")).toContain("sandbox");
    expect(await response.text()).toBe("image-data");
  });

  it("serves neither a denied image nor an active non-image document", async () => {
    fetchStorage
      .mockResolvedValueOnce(new Response("storage-error", { status: 403 }))
      .mockResolvedValueOnce(new Response("<html></html>", { headers: { "Content-Type": "text/html" } }));

    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await GET(request, { params });
      expect(response.status).toBe(404);
      expect(await response.text()).toBe("");
    }
  });
});
