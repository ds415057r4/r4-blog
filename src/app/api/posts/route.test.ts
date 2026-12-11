import { createClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServerSupabaseClient, getSessionUser } from "@/lib/supabase/server";
import { PATCH } from "./[id]/route";
import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(),
  getSessionUser: vi.fn(),
}));

const post = { id: "post-1", author_id: "owner-1", status: "draft", published_at: null };
const fetchDatabase = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.example");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
  fetchDatabase.mockReset();
  vi.mocked(createServerSupabaseClient).mockResolvedValue(
    createClient("https://project.example", "public-test-key", {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: fetchDatabase },
    })
  );
  vi.mocked(getSessionUser).mockResolvedValue({
    user: { id: post.author_id } as NonNullable<Awaited<ReturnType<typeof getSessionUser>>["user"]>,
    isOwner: true,
    requiresMfa: false,
  });

  fetchDatabase.mockImplementation(async (_url, init) => {
    if (init?.method === "GET") return Response.json([post]);

    const payload = JSON.parse(String(init?.body));
    if (Object.hasOwn(payload, "display_mode")) {
      return Response.json(
        { message: "Could not find the 'display_mode' column of 'posts' in the schema cache" },
        { status: 400 }
      );
    }
    return Response.json({ ...post, ...payload });
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("writes to a posts table without display_mode", () => {
  it.each(["draft", "published"] as const)("creates a %s post", async (status) => {
    const request = new Request("https://blog.example/api/posts", {
      method: "POST",
      body: JSON.stringify({ title: "제목", content: "본문", source_type: "text", status }),
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ post: { status, content: "본문" } });
  });

  it("publishes an existing draft even when an older editor sends display_mode", async () => {
    const request = new Request(`https://blog.example/api/posts/${post.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: "제목",
        content: "수정한 본문",
        source_type: "text",
        status: "published",
        display_mode: "long",
      }),
    });

    const response = await PATCH(request, { params: Promise.resolve({ id: post.id }) });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      post: { status: "published", content: "수정한 본문", published_at: expect.any(String) },
    });
  });
});
