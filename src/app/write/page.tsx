import { redirect } from "next/navigation";
import { PostEditor } from "@/components/editor/PostEditor";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function WritePage() {
  const configured = isSupabaseConfigured();
  const { isOwner } = await getSessionUser();

  if (configured && !isOwner) {
    redirect("/login?next=/write");
  }

  return <PostEditor mode="create" isDemo={!configured} />;
}
