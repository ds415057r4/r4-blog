import { NextResponse } from "next/server";
import { generateMarkdownExport } from "@/lib/markdown/export";
import { getPostById } from "@/lib/posts";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { resolveExportedPostImages } from "@/lib/supabase/post-images";
import { getSessionUser } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { origin, searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "md";

  if (format !== "md") {
    return NextResponse.json(
      { error: "지원하지 않는 내보내기 형식입니다." },
      { status: 400 }
    );
  }

  let isOwner = true;
  if (isSupabaseConfigured()) {
    const session = await getSessionUser();
    if (!session.user) {
      return NextResponse.json(
        { error: "내보내기는 로그인한 소유자만 사용할 수 있습니다." },
        { status: 401 }
      );
    }
    if (!session.isOwner) {
      return NextResponse.json(
        { error: "작성자 권한이 없습니다." },
        { status: 403 }
      );
    }
    isOwner = session.isOwner;
  }

  const { id } = await context.params;
  const { post } = await getPostById(id, isOwner);

  if (!post) {
    return NextResponse.json({ error: "글을 찾을 수 없습니다." }, { status: 404 });
  }

  const { filename, content } = generateMarkdownExport({
    ...post,
    content: resolveExportedPostImages(post.content, origin),
  });
  const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_");
  const encodedFilename = encodeURIComponent(filename);

  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedFilename}`,
      "Cache-Control": "no-store",
    },
  });
}
