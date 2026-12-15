import { NextResponse } from "next/server";
import { rejectBotRequest } from "@/lib/botid";
import { containsOnlyOwnedImages } from "@/lib/markdown/image-post";
import { getPostById } from "@/lib/posts";
import { isSeriesEpisodeFormat } from "@/lib/series/model";
import { hasSeriesMembership } from "@/lib/series/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createServerSupabaseClient,
  getSessionUser,
} from "@/lib/supabase/server";
import type { PostStatus, SourceType } from "@/types/post";

const SOURCE_TYPES = new Set<SourceType>(["text", "youtube", "twitter", "github", "image"]);
const POST_STATUSES = new Set<PostStatus>(["draft", "published"]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { isOwner } = await getSessionUser();
  const { post } = await getPostById(id, isOwner);

  if (!post) {
    return NextResponse.json({ error: "글을 찾을 수 없습니다." }, { status: 404 });
  }

  return NextResponse.json({ post });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const botResponse = await rejectBotRequest();
  if (botResponse) return botResponse;

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "데모 모드에서는 글을 수정할 수 없습니다." },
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

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase 클라이언트를 생성할 수 없습니다." },
      { status: 500 }
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("posts")
    .select("id, author_id, published_at, status, source_type, series_format")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "글을 찾을 수 없습니다." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "잘못된 요청 형식입니다." }, { status: 400 });
  }

  const sourceType = body.source_type as SourceType;
  const seriesFormat = body.series_format;
  if (seriesFormat !== undefined && !isSeriesEpisodeFormat(seriesFormat)) {
    return NextResponse.json({ error: "하위 글의 단문·장문 구분을 확인해 주세요." }, { status: 400 });
  }
  const untitledEpisode = (seriesFormat ?? existing.series_format) === "short";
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
  if ((sourceType !== "text" && existing.source_type === "text") ||
      (isImage && existing.source_type !== "image")) {
    const isSeriesChild = await hasSeriesMembership(id);
    if (isSeriesChild === null) {
      return NextResponse.json({ error: "시리즈 연결을 확인하지 못했습니다. 다시 시도해 주세요." }, { status: 503 });
    }
    if (isSeriesChild) {
      return NextResponse.json({ error: "하위 콘텐츠는 일반 글로만 작성할 수 있습니다." }, { status: 409 });
    }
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

  const publishedAt =
    status === "published"
      ? existing.published_at || new Date().toISOString()
      : existing.published_at;

  const { data, error } = await supabase
    .from("posts")
    .update({
      title: title || null,
      content,
      source_type: sourceType,
      source_url: sourceUrl,
      source_meta: sourceMeta,
      tags,
      status,
      published_at: publishedAt,
      ...(seriesFormat !== undefined && { series_format: seriesFormat }),
    })
    .eq("id", id)
    .eq("author_id", user.id)
    .select("*")
    .single();

  if (error?.code === "22023") {
    return NextResponse.json({ error: "단문·장문 구분은 시리즈의 하위 글에서만 바꿀 수 있습니다." }, { status: 409 });
  }
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ post: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const botResponse = await rejectBotRequest();
  if (botResponse) return botResponse;

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "데모 모드에서는 글을 삭제할 수 없습니다." },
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

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase 클라이언트를 생성할 수 없습니다." },
      { status: 500 }
    );
  }

  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", id)
    .eq("author_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
