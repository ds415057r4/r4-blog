import { type SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { DEMO_POSTS } from "@/lib/demo-posts";
import { sanitizePostgrestQuery } from "@/lib/posts";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPostDisplayTitle } from "@/lib/utils";
import type { Post } from "@/types/post";
import { isSeriesUuid, SERIES_POSTS_PAGE_SIZE, type SeriesDetail, type SeriesNavigation, type SeriesPost, type SeriesSummary } from "./model";

const POST_FIELDS = "id, title, source_type, source_meta, status";
const EPISODE_FIELDS = `post:posts!inner(${POST_FIELDS}, series_format)`;
const SERIES_FIELDS = `id, title, description, root:posts!series_root_post_id_fkey(${POST_FIELDS})`;
const READ_BATCH_SIZE = 200;

type PostRow = Pick<Post, "id" | "title" | "source_type" | "source_meta" | "status">;
type EpisodeRow = PostRow & Pick<Post, "series_format">;
type SeriesRow = Omit<SeriesDetail, "posts" | "root"> & { root: PostRow | null };

function toSeriesPost(post: PostRow): SeriesPost {
  return { id: post.id, title: getPostDisplayTitle({ ...post, content: "" }), status: post.status };
}

function toSeriesEpisode(post: EpisodeRow): SeriesDetail["posts"][number] {
  return { ...toSeriesPost(post), format: post.series_format ?? "long" };
}

function demoPost(id: string): SeriesPost | null {
  const post = DEMO_POSTS.find((entry) => entry.id === id && entry.status === "published");
  return post ? toSeriesPost(post) : null;
}

const demoSeries: SeriesDetail = {
  id: "demo-timeline",
  title: "타임라인 블로그 만들기",
  description: "타임라인의 구성과 소유자 권한을 설계한 기록입니다.",
  version: 1,
  root: demoPost("demo-long-architecture"),
  posts: ["demo-long-github-repo"].map(demoPost).filter((post) => post !== null)
    .map((post) => ({ ...post, format: "long" })),
};

async function seriesReader(isOwner: boolean) {
  // A public page always reads with the anonymous role unless the app confirmed owner MFA.
  if (!isOwner) {
    return createPublicSupabaseClient();
  }
  return createServerSupabaseClient();
}

async function readBatches<Row>(
  page: (start: number, end: number) => PromiseLike<{ data: Row[] | null; error: unknown }>
): Promise<Row[]> {
  const result: Row[] = [];
  for (let start = 0; ; start += READ_BATCH_SIZE) {
    const { data, error } = await page(start, start + READ_BATCH_SIZE - 1);
    if (error) throw error;
    if (!data) break;
    result.push(...data);
    if (data.length < READ_BATCH_SIZE) break;
  }
  return result;
}

export async function listSeries(isOwner: boolean): Promise<SeriesSummary[]> {
  const reader = await seriesReader(isOwner);
  if (!reader) {
    const { id, title, description, root, posts } = demoSeries;
    return [{ id, title, description, root, episodeCount: posts.length }];
  }

  const rows = await readBatches((start, end) => reader
    .from("series")
    .select(`${SERIES_FIELDS}, series_posts(count)`)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .range(start, end)
    .overrideTypes<(Omit<SeriesRow, "version"> & { series_posts: { count: number }[] })[], { merge: false }>());

  return rows.map(({ id, title, description, root, series_posts }) => ({
    id, title, description, root: root ? toSeriesPost(root) : null,
    episodeCount: series_posts[0]?.count ?? 0,
  }));
}

export async function readSeries(id: string, isOwner: boolean): Promise<SeriesDetail | null> {
  const reader = await seriesReader(isOwner);
  if (!reader) return id === demoSeries.id ? demoSeries : null;
  if (!isSeriesUuid(id)) return null;

  const { data, error } = await reader.from("series")
    .select(`${SERIES_FIELDS}, version`)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<SeriesRow, { merge: false }>();
  if (error) throw error;
  if (!data) return null;

  const rows = await readBatches((start, end) => reader.from("series_posts")
    .select(EPISODE_FIELDS)
    .eq("series_id", id)
    .order("position")
    .range(start, end)
    .overrideTypes<{ post: EpisodeRow }[], { merge: false }>());

  return {
    ...data,
    root: data.root ? toSeriesPost(data.root) : null,
    posts: rows.map(({ post }) => toSeriesEpisode(post)),
  };
}

const readRelatedSeries = cache(async (postId: string, isOwner: boolean) => {
  const reader = await seriesReader(isOwner);
  if (!reader || !isSeriesUuid(postId)) return { reader, series: [] };

  const series = await readBatches((start, end) => reader.from("series")
    .select(`id,title,root:posts!series_root_post_id_fkey!inner(${POST_FIELDS}),membership:series_posts()`)
    .eq("root.status", "published")
    .eq("membership.post_id", postId)
    .or(`root_post_id.eq.${postId},membership.not.is.null`)
    .order("updated_at", { ascending: false })
    .order("id")
    .range(start, end)
    .overrideTypes<{ id: string; title: string; root: PostRow }[], { merge: false }>());
  return { reader, series };
});

export async function readSeriesReferences(postId: string, isOwner: boolean) {
  const { reader, series } = await readRelatedSeries(postId, isOwner);
  if (!reader) {
    const { root, posts } = demoSeries;
    return root && posts.some((post) => post.id === postId) ? [root] : [];
  }

  const roots = new Map<string, SeriesPost>();
  for (const { root } of series) {
    if (root.id !== postId && !roots.has(root.id)) roots.set(root.id, toSeriesPost(root));
  }
  return Array.from(roots.values());
}

export async function readSeriesForPost(postId: string, isOwner: boolean): Promise<SeriesNavigation[]> {
  const { reader, series } = await readRelatedSeries(postId, isOwner);
  if (!reader) {
    const { id, title, root, posts } = demoSeries;
    return root && (root.id === postId || posts.some((post) => post.id === postId))
      ? [{ id, title, root, posts }]
      : [];
  }

  if (series.length === 0) return [];

  const episodes = await readBatches((start, end) => reader.from("series_posts")
    .select(`series_id,${EPISODE_FIELDS}`)
    .in("series_id", series.map(({ id }) => id))
    .eq("post.status", "published")
    .order("series_id")
    .order("position")
    .range(start, end)
    .overrideTypes<{ series_id: string; post: EpisodeRow }[], { merge: false }>());

  const postsBySeries = new Map<string, SeriesDetail["posts"]>();
  for (const { series_id, post } of episodes) {
    const posts = postsBySeries.get(series_id) ?? [];
    posts.push(toSeriesEpisode(post));
    postsBySeries.set(series_id, posts);
  }
  return series.map(({ id, title, root }) => ({
    id, title, root: toSeriesPost(root), posts: postsBySeries.get(id) ?? [],
  }));
}

export async function hasSeriesMembership(postId: string): Promise<boolean | null> {
  const client = await createServerSupabaseClient();
  if (!client) return null;

  const { data, error } = await client.from("series_posts")
    .select("post_id")
    .eq("post_id", postId)
    .limit(1)
    .maybeSingle();

  return error ? null : Boolean(data);
}

export async function canCreateSeriesChild(postId: string): Promise<boolean> {
  return (await hasSeriesMembership(postId)) === false;
}

export async function listOwnerSeriesPosts(
  client: SupabaseClient,
  ownerId: string,
  search: string,
  offset: number
) {
  const cleaned = sanitizePostgrestQuery(search);
  let query = client.from("posts")
    .select(POST_FIELDS)
    .eq("author_id", ownerId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + SERIES_POSTS_PAGE_SIZE);

  if (cleaned) {
    query = query.or(
      `title.ilike.%${cleaned}%,source_url.ilike.%${cleaned}%,source_meta->>title.ilike.%${cleaned}%,source_meta->>tweetText.ilike.%${cleaned}%`
    );
  }

  const { data, error } = await query.overrideTypes<PostRow[], { merge: false }>();
  if (error) throw error;

  const rows = data ?? [];
  return {
    posts: rows.slice(0, SERIES_POSTS_PAGE_SIZE).map(toSeriesPost),
    nextOffset: rows.length > SERIES_POSTS_PAGE_SIZE ? offset + SERIES_POSTS_PAGE_SIZE : null,
  };
}

export interface SitemapSeriesEntry {
  id: string;
  updated_at: string;
}

export async function listPublicSeriesForSitemap(): Promise<SitemapSeriesEntry[]> {
  const reader = createPublicSupabaseClient();
  if (!reader) {
    const fallbackUpdatedAt =
      DEMO_POSTS.find((p) => p.id === demoSeries.root?.id)?.updated_at ?? "2026-12-10T11:30:00Z";
    return [{ id: demoSeries.id, updated_at: fallbackUpdatedAt }];
  }

  return readBatches((start, end) =>
    reader
      .from("series")
      .select("id, updated_at")
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .range(start, end)
      .overrideTypes<SitemapSeriesEntry[], { merge: false }>()
  );
}
