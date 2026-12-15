import { createClient } from "@supabase/supabase-js";
import { checkBotId } from "botid/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServerSupabaseClient, getSessionUser } from "@/lib/supabase/server";
import { PATCH } from "./[id]/route";
import { POST } from "./route";

vi.mock("botid/server", () => ({
  checkBotId: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(),
  getSessionUser: vi.fn(),
}));

const post = { id: "post-1", author_id: "00000000-0000-4000-8000-000000000001", status: "draft", published_at: null, source_type: "text" };
const fetchDatabase = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.example");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
  fetchDatabase.mockReset();
  vi.mocked(checkBotId).mockResolvedValue({
    isHuman: true,
    isBot: false,
    isVerifiedBot: false,
    bypassed: true,
  });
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

describe("writes series episode formats", () => {
  const rootId = "00000000-0000-4000-8000-000000000001";
  const childId = "00000000-0000-4000-8000-000000000002";

  function childRequest(root: string, format?: string, sourceType = "text") {
    return new Request("https://blog.example/api/posts", {
      method: "POST",
      body: JSON.stringify({
        title: "후속 글",
        content: "본문",
        source_type: sourceType,
        status: "draft",
        series_root_id: root,
        series_child_id: childId,
        series_format: format,
      }),
    });
  }

  it.each([[undefined, "long"], ["short", "short"]])("creates a child with format %s", async (format, expected) => {
    fetchDatabase.mockResolvedValueOnce(Response.json({ id: childId, status: "draft" }));

    const response = await POST(childRequest(rootId, format));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ post: { id: childId, status: "draft" } });
    expect(fetchDatabase).toHaveBeenCalledTimes(1);
    const [url, init] = fetchDatabase.mock.calls[0];
    expect(String(url)).toBe("https://project.example/rest/v1/rpc/create_series_child");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      p_root_id: rootId,
      p_child_id: childId,
      p_series_format: expected,
      p_post: { title: format === "short" ? null : "후속 글", content: "본문", status: "draft" },
    });
  });

  it("rejects invalid root IDs without writing to the database", async () => {
    expect((await POST(childRequest("invalid"))).status).toBe(400);
    expect(fetchDatabase).not.toHaveBeenCalled();
  });

  it("rejects invalid formats without writing to the database", async () => {
    expect((await POST(childRequest(rootId, "note"))).status).toBe(400);
    expect(fetchDatabase).not.toHaveBeenCalled();
  });

  it.each(["youtube", "twitter", "github"])("rejects a %s child before any database write", async (sourceType) => {
    expect((await POST(childRequest(rootId, "short", sourceType))).status).toBe(400);
    expect(fetchDatabase).not.toHaveBeenCalled();
  });

  it("does not let an existing text child switch to an external source", async () => {
    fetchDatabase.mockResolvedValueOnce(Response.json([post]));
    fetchDatabase.mockResolvedValueOnce(Response.json([{ post_id: post.id }]));
    const request = new Request(`https://blog.example/api/posts/${post.id}`, {
      method: "PATCH",
      body: JSON.stringify({ source_type: "youtube", source_url: "https://www.youtube.com/watch?v=example" }),
    });

    const response = await PATCH(request, { params: Promise.resolve({ id: post.id }) });
    expect(response.status).toBe(409);
    expect(fetchDatabase.mock.calls.map(([, init]) => init?.method)).toEqual(["GET", "GET"]);
  });

  it("sends an episode format on update only when supplied", async () => {
    const request = new Request(`https://blog.example/api/posts/${post.id}`, {
      method: "PATCH",
      body: JSON.stringify({ title: "후속 글", content: "본문", source_type: "text", status: "draft", series_format: "short" }),
    });
    const response = await PATCH(request, { params: Promise.resolve({ id: post.id }) });
    expect(response.status).toBe(200);
    expect(JSON.parse(String(fetchDatabase.mock.calls[1][1]?.body))).toMatchObject({ series_format: "short", title: null });
  });
});

describe("image posts", () => {
  const images = `![첫 사진](/api/post-images/${post.author_id}/first.png)\n\n![둘째 사진](/api/post-images/${post.author_id}/second.jpg)`;

  function imageRequest(content: string) {
    return new Request("https://blog.example/api/posts", {
      method: "POST",
      body: JSON.stringify({ source_type: "image", content, status: "published" }),
    });
  }

  it("publishes multiple owned images without a title or source URL", async () => {
    const response = await POST(imageRequest(images));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ post: {
      source_type: "image", status: "published", title: null, source_url: null, content: images,
    } });
  });

  it.each(["", "![photo](https://example.com/photo.png)", "![photo](/api/post-images/00000000-0000-4000-8000-000000000002/photo.png)"])(
    "rejects missing or foreign images",
    async (content) => {
      expect((await POST(imageRequest(content))).status).toBe(400);
      expect(fetchDatabase).not.toHaveBeenCalled();
    }
  );
});

describe("bot protection", () => {
  it("rejects unverified bot requests before reading auth or writing to the database", async () => {
    vi.mocked(checkBotId).mockResolvedValueOnce({
      isHuman: false,
      isBot: true,
      isVerifiedBot: false,
      bypassed: false,
    });

    const request = new Request("https://blog.example/api/posts", {
      method: "POST",
      body: JSON.stringify({ title: "제목", content: "본문", source_type: "text", status: "published" }),
    });

    const response = await POST(request);
    expect(response.status).toBe(403);
    expect(fetchDatabase).not.toHaveBeenCalled();
  });
});
