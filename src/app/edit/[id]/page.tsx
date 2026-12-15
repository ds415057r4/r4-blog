import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PostEditor } from "@/components/editor/PostEditor";
import { getPostById } from "@/lib/posts";
import { hasSeriesMembership } from "@/lib/series/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "글 수정",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const configured = isSupabaseConfigured();
  const { isOwner } = await getSessionUser();

  if (configured && !isOwner) {
    redirect(`/login?next=/edit/${id}`);
  }

  const { post, isDemo } = await getPostById(id, true);
  if (!post) {
    notFound();
  }

  const episodeFormat = !isDemo && (await hasSeriesMembership(id))
    ? post.series_format ?? "long"
    : undefined;

  return <PostEditor key={post.id} mode="edit" initialPost={post} isDemo={isDemo} episodeFormat={episodeFormat} />;
}
