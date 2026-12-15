import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { findSeriesPosts } from "@/app/series/actions";
import { SeriesEditor } from "@/components/series/SeriesEditor";
import { isSeriesUuid } from "@/lib/series/model";
import { readSeries } from "@/lib/series/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "시리즈 편집",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EditSeriesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSupabaseConfigured() || !isSeriesUuid(id)) notFound();
  if (!(await getSessionUser()).isOwner) redirect(`/login?next=/series/${id}/edit`);

  const [series, candidates] = await Promise.all([readSeries(id, true), findSeriesPosts("", 0)]);
  if (!series) notFound();

  return <SeriesEditor key={series.id} series={series} initialCandidates={candidates} />;
}
