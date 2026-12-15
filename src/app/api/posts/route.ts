import { NextResponse } from "next/server";
import { rejectBotRequest } from "@/lib/botid";
import { TIMELINE_PAGE_SIZE } from "@/lib/constants";
import { containsOnlyOwnedImages } from "@/lib/markdown/image-post";
import { getTimelinePosts } from "@/lib/posts";
import { isSeriesEpisodeFormat, isSeriesUuid } from "@/lib/series/model";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createServerSupabaseClient,
  getSessionUser,
} from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import type { PostStatus, SourceType } from "@/types/post";

const SOURCE_TYPES = new Set<SourceType>(["text", "youtube", "twitter", "github", "image"]);
const POST_STATUSES = new Set<PostStatus>(["draft", "published"]);

export async function GET(request: Request) {
  const botResponse = await rejectBotRequest();
  if (botResponse) return botResponse;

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
  const botResponse = await rejectBotRequest();
  if (botResponse) return botResponse;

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
  const rootId = body.series_root_id;
  const childId = body.series_child_id;
  const seriesFormat = body.series_format;
  const creatingChild = rootId !== undefined || childId !== undefined;
  if (creatingChild && (!isSeriesUuid(rootId) || !isSeriesUuid(childId))) {
    return NextResponse.json({ error: "하위 콘텐츠의 기준 글을 확인해 주세요." }, { status: 400 });
  }
  if (creatingChild && sourceType !== "text") {
    return NextResponse.json({ error: "하위 콘텐츠는 일반 글로만 작성할 수 있습니다." }, { status: 400 });
  }
  if (seriesFormat !== undefined && (!creatingChild || !isSeriesEpisodeFormat(seriesFormat))) {
    return NextResponse.json({ error: "하위 글의 단문·장문 구분을 확인해 주세요." }, { status: 400 });
  }
  const untitledEpisode = creatingChild && seriesFormat === "short";
  const isImage = sourceType === "image";
  const status = (body.status as PostStatus) || "published";
  const title = !isImage && !untitledEpisode && typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content : "";
  const sourceUrl =
    !isImage && typeof body.source_url === "string" && body.source_url.trim()
      ? body.source_url.trim()
      : null;
  const sourceMeta =
    !isImage && body.source_meta &&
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
  if (!POST_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "올바르지 않은 발행 상태입니다." },
      { status: 400 }
    );
  }
  if (sourceType === "text" && !title && !untitledEpisode) {
    return NextResponse.json(
      { error: "일반 글은 제목을 반드시 입력해야 합니다." },
      { status: 400 }
    );
  }
  if (isImage && !containsOnlyOwnedImages(content, user.id)) {
    return NextResponse.json({ error: "업로드한 이미지를 한 장 이상 추가해 주세요." }, { status: 400 });
  }
  if (sourceType !== "text" && !isImage && !sourceUrl) {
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

  const post = {
    title: title || null,
    slug,
    content,
    source_type: sourceType,
    source_url: sourceUrl,
    source_meta: sourceMeta,
    tags,
    status,
  };

  if (creatingChild) {
    const { data, error } = await supabase.rpc("create_series_child", {
      p_root_id: rootId,
      p_child_id: childId,
      p_post: post,
      p_series_format: seriesFormat ?? "long",
    }).single();

    if (error?.code === "P0002") {
      return NextResponse.json({ error: "기준 글을 찾을 수 없습니다." }, { status: 404 });
    }
    if (error?.code === "22023") {
      return NextResponse.json({ error: "하위 글 아래에는 하위 콘텐츠를 만들 수 없습니다." }, { status: 409 });
    }
    if (error || !data) {
      return NextResponse.json({ error: "하위 콘텐츠를 저장하지 못했습니다. 다시 시도해 주세요." }, { status: 500 });
    }
    return NextResponse.json({ post: data }, { status: 201 });
  }

  const { data, error } = await supabase.from("posts").insert({
    ...post,
    author_id: user.id,
    published_at: status === "published" ? new Date().toISOString() : null,
  }).select("*").single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ post: data }, { status: 201 });
}
