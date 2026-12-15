import { NextResponse } from "next/server";
import { rejectBotRequest } from "@/lib/botid";
import { fetchSourceMetadata } from "@/lib/metadata/fetch-metadata";
import { isSafeExternalHttpUrl } from "@/lib/metadata/parse-url";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";
import type { SourceType } from "@/types/post";

const ALLOWED_SOURCE_TYPES = new Set<SourceType>([
  "text",
  "youtube",
  "twitter",
  "github",
]);

export async function POST(request: Request) {
  const botResponse = await rejectBotRequest();
  if (botResponse) return botResponse;

  if (isSupabaseConfigured()) {
    const { user, isOwner } = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "로그인이 필요합니다." },
        { status: 401 }
      );
    }
    if (!isOwner) {
      return NextResponse.json(
        { error: "작성자 권한이 없습니다." },
        { status: 403 }
      );
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "잘못된 JSON 요청입니다." },
      { status: 400 }
    );
  }

  const record =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const url = typeof record.url === "string" ? record.url.trim() : "";
  const rawType =
    typeof record.sourceType === "string" ? record.sourceType : undefined;
  const preferredType =
    rawType && ALLOWED_SOURCE_TYPES.has(rawType as SourceType)
      ? (rawType as SourceType)
      : undefined;

  if (!url) {
    return NextResponse.json(
      { error: "URL을 입력해 주세요." },
      { status: 400 }
    );
  }

  if (!isSafeExternalHttpUrl(url)) {
    return NextResponse.json(
      { error: "허용되지 않거나 올바르지 않은 외부 URL입니다." },
      { status: 400 }
    );
  }

  try {
    const result = await fetchSourceMetadata(url, preferredType);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "메타데이터를 가져오는 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
