import { NextResponse } from "next/server";
import { TIMELINE_PAGE_SIZE } from "@/lib/constants";
import { getTimelinePosts } from "@/lib/posts";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createServerSupabaseClient,
  getSessionUser,
} from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import type { DisplayMode, PostStatus, SourceType } from "@/types/post";

const SOURCE_TYPES = new Set<SourceType>(["text", "youtube", "twitter", "github"]);
const DISPLAY_MODES = new Set<DisplayMode>(["short", "long"]);
const POST_STATUSES = new Set<PostStatus>(["draft", "published"]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawSource = searchParams.get("source") || "all";
  const source =
    rawSource === "all" || SOURCE_TYPES.has(rawSource as SourceType)
      ? (rawSource as SourceType | "all")
      : "all";
  const tag = searchParams.get("tag");
  const q = searchParams.get("q");
  const wantDrafts = searchParams.get("includeDrafts") === "true";

  const offset = Math.max(0, Number(searchParams.get("offset") || 0) || 0);
  const limit = Math.min(
    50,
    Math.max(
      1,
      Number(searchParams.get("limit") || TIMELINE_PAGE_SIZE) ||
        TIMELINE_PAGE_SIZE
    )
  );

  const { isOwner } = await getSessionUser();
  const result = await getTimelinePosts({
    source,
    tag: tag || null,
    q: q || null,
    includeDrafts: wantDrafts && isOwner,
    offset,
    limit,
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Supabase가 연결되지 않은 데모 모드입니다. .env.local 설정 후 글을 저장할 수 있습니다.",
      },
      { status: 503 }
    );
  }

  const { user, isOwner } = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }
  if (!isOwner) {
    return NextResponse.json(
      { error: "작성자 권한이 없습니다." },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "잘못된 요청 형식입니다." }, { status: 400 });
  }

  const sourceType = body.source_type as SourceType;
  const displayMode = (body.display_mode as DisplayMode) || "short";
  const status = (body.status as PostStatus) || "published";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content : "";
  const sourceUrl =
    typeof body.source_url === "string" && body.source_url.trim()
      ? body.source_url.trim()
      : null;
  const sourceMeta =
    body.source_meta &&
    typeof body.source_meta === "object" &&
    !Array.isArray(body.source_meta)
      ? (body.source_meta as Record<string, unknown>)
      : {};
  const tags = Array.isArray(body.tags)
    ? Array.from(
        new Set(
          body.tags
            .filter((t): t is string => typeof t === "string")
            .map((t) => t.trim())
            .filter(Boolean)
        )
      )
    : [];

  if (!SOURCE_TYPES.has(sourceType)) {
    return NextResponse.json(
      { error: "올바르지 않은 출처 유형입니다." },
      { status: 400 }
    );
  }
  if (!DISPLAY_MODES.has(displayMode)) {
    return NextResponse.json(
      { error: "올바르지 않은 표시 모드입니다." },
      { status: 400 }
    );
  }
  if (!POST_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "올바르지 않은 발행 상태입니다." },
      { status: 400 }
    );
  }
  if (sourceType === "text" && !title) {
    return NextResponse.json(
      { error: "일반 글은 제목을 반드시 입력해야 합니다." },
      { status: 400 }
    );
  }
  if (sourceType !== "text" && !sourceUrl) {
    return NextResponse.json(
      { error: "출처 기반 글은 원본 URL을 입력해 주세요." },
      { status: 400 }
    );
  }

  const baseForSlug =
    title ||
    (typeof sourceMeta.title === "string" ? sourceMeta.title : "") ||
    sourceType;
  const slugBase = slugify(baseForSlug);
  const slug = slugBase
    ? `${slugBase}-${Math.random().toString(36).slice(2, 6)}`
    : null;

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase 클라이언트를 생성할 수 없습니다." },
      { status: 500 }
    );
  }

  const { data, error } = await supabase
    .from("posts")
    .insert({
      author_id: user.id,
      title: title || null,
      slug,
      content,
      source_type: sourceType,
      source_url: sourceUrl,
      source_meta: sourceMeta,
      display_mode: displayMode,
      tags,
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ post: data }, { status: 201 });
}
