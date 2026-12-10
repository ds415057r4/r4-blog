import { getSupabaseConfig } from "@/lib/supabase/config";
import { getPostImageObjectPath, POST_IMAGE_BUCKET } from "@/lib/supabase/post-images";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(
  request: Request,
  { params }: { params: Promise<{ owner: string; filename: string }> }
) {
  const { owner, filename } = await params;
  const path = getPostImageObjectPath(owner, filename);
  const config = getSupabaseConfig();
  if (!path || !config) return new Response(null, { status: 404, headers: NO_STORE });

  const supabase = await createServerSupabaseClient();
  if (!supabase) return new Response(null, { status: 404, headers: NO_STORE });

  try {
    // Storage verifies this session token and applies its object policies.
    const { data: { session } } = await supabase.auth.getSession();
    const url = new URL(`/storage/v1/object/authenticated/${POST_IMAGE_BUCKET}/${path}`, config.url);
    const result = await fetch(url, {
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${session?.access_token ?? config.publishableKey}`,
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
    });

    const mediaType = result.headers.get("Content-Type")?.split(";", 1)[0].trim();
    if (!result.ok || !mediaType || !/^image\/[a-z0-9.+-]+$/i.test(mediaType)) {
      await result.body?.cancel();
      return new Response(null, { status: 404, headers: NO_STORE });
    }

    return new Response(result.body, {
      headers: {
        ...NO_STORE,
        "Content-Type": mediaType,
        "Content-Security-Policy": "sandbox; default-src 'none'",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502, headers: NO_STORE });
  }
}
