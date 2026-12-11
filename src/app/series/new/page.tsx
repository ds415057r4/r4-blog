import { notFound, redirect } from "next/navigation";
import { SeriesEditor } from "@/components/series/SeriesEditor";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";
import { findSeriesPosts } from "../actions";

export const dynamic = "force-dynamic";

export default async function CreateSeriesPage() {
  if (!isSupabaseConfigured()) notFound();
  if (!(await getSessionUser()).isOwner) redirect("/login?next=/series/new");

  return <SeriesEditor initialCandidates={await findSeriesPosts("", 0)} />;
}
