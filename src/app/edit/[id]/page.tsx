import { notFound, redirect } from "next/navigation";
import { PostEditor } from "@/components/editor/PostEditor";
import { getPostById } from "@/lib/posts";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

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

  return <PostEditor mode="edit" initialPost={post} isDemo={isDemo} />;
}
