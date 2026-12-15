import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PostEditor } from "@/components/editor/PostEditor";
import { getPostById } from "@/lib/posts";
import { isSeriesUuid } from "@/lib/series/model";
import { canCreateSeriesChild } from "@/lib/series/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";
import { getPostDisplayTitle } from "@/lib/utils";

export const metadata: Metadata = {
  title: "글쓰기",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function WritePage({
  searchParams,
}: {
  searchParams: Promise<{ seriesRoot?: string | string[] }>;
}) {
  const { seriesRoot } = await searchParams;
  if (seriesRoot !== undefined && !isSeriesUuid(seriesRoot)) notFound();
  const writePath = seriesRoot ? `/write?seriesRoot=${seriesRoot}` : "/write";
  const configured = isSupabaseConfigured();
  const { user, isOwner } = await getSessionUser();

  if (configured && !isOwner) {
    redirect(`/login?next=${encodeURIComponent(writePath)}`);
  }

  if (seriesRoot) {
    if (!configured || !user) notFound();
    const { post } = await getPostById(seriesRoot, true);
    if (!post || post.author_id !== user.id || !(await canCreateSeriesChild(post.id))) {
      notFound();
    }

    return <PostEditor key={post.id} mode="create" isDemo={false} seriesRoot={{
      id: post.id,
      title: getPostDisplayTitle(post),
    }} />;
  }

  return <PostEditor mode="create" isDemo={!configured} />;
}
