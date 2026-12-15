import type { Post, SourceType } from "@/types/post";
import { TIMELINE_PAGE_SIZE } from "./constants";
import { DEMO_POSTS } from "./demo-posts";
import { getTimelinePreview } from "./markdown/timeline-preview";
import { isSupabaseConfigured } from "./supabase/config";
import { createPublicSupabaseClient } from "./supabase/public";
import { createServerSupabaseClient } from "./supabase/server";
import { getPostDisplayTitle } from "./utils";

function toTimelinePost(post: Post): Post {
  if (post.source_type === "image") return post;
  return { ...post, content: getTimelinePreview(post.content) };
}

export interface TimelineQueryOptions {
  source?: SourceType | "all";
  tag?: string | null;
  q?: string | null;
  includeDrafts?: boolean;
  offset?: number;
  limit?: number;
}

export interface TimelineQueryResult {
  posts: Post[];
  hasMore: boolean;
  availableTags: string[];
  isDemo: boolean;
}

export function sanitizePostgrestQuery(raw: string): string {
  // Remove characters that could break PostgREST `.or()` filter syntax
  return raw.replace(/[,%()'"\\]/g, " ").trim().slice(0, 80);
}

function matchesSearch(post: Post, queryLower: string): boolean {
  const inTitle = (post.title || "").toLowerCase().includes(queryLower);
  const inContent = post.content.toLowerCase().includes(queryLower);
  const inTags = post.tags.some((t) => t.toLowerCase().includes(queryLower));
  const inMeta = JSON.stringify(post.source_meta || {})
    .toLowerCase()
    .includes(queryLower);
  return inTitle || inContent || inTags || inMeta;
}

export async function getTimelinePosts(
  options: TimelineQueryOptions = {}
): Promise<TimelineQueryResult> {
  const {
    source = "all",
    tag = null,
    q = null,
    includeDrafts = false,
    offset = 0,
    limit = TIMELINE_PAGE_SIZE,
  } = options;

  if (!isSupabaseConfigured()) {
    const allDemo = DEMO_POSTS.filter(
      (p) => includeDrafts || p.status === "published"
    );
    const availableTags = Array.from(
      new Set(allDemo.flatMap((p) => p.tags))
    ).sort();

    let filtered = allDemo;
    if (source && source !== "all") {
      filtered = filtered.filter((p) => p.source_type === source);
    }
    if (tag) {
      filtered = filtered.filter((p) => p.tags.includes(tag));
    }
    if (q && q.trim()) {
      const lower = q.trim().toLowerCase();
      filtered = filtered.filter((p) => matchesSearch(p, lower));
    }

    const slice = filtered.slice(offset, offset + limit).map(toTimelinePost);
    return {
      posts: slice,
      hasMore: offset + slice.length < filtered.length,
      availableTags,
      isDemo: true,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { posts: [], hasMore: false, availableTags: [], isDemo: true };
  }

  let query = supabase
    .from("posts")
    .select("*")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (!includeDrafts) {
    query = query.eq("status", "published");
  }

  if (source && source !== "all") {
    query = query.eq("source_type", source);
  }

  if (tag) {
    query = query.contains("tags", [tag]);
  }

  if (q && q.trim()) {
    const clean = sanitizePostgrestQuery(q);
    if (clean) {
      query = query.or(
        `title.ilike.%${clean}%,content.ilike.%${clean}%,source_url.ilike.%${clean}%`
      );
    }
  }

  // Fetch limit + 1 to detect hasMore cleanly
  query = query.range(offset, offset + limit);

  const { data, error } = await query;
  if (error) {
    console.error("Failed to query timeline posts:", error.message);
    return { posts: [], hasMore: false, availableTags: [], isDemo: false };
  }

  const rows = (data || []) as Post[];
  const hasMore = rows.length > limit;
  const posts = (hasMore ? rows.slice(0, limit) : rows).map(toTimelinePost);
  const { data: references, error: referenceError } = posts.length
    ? await supabase.from("series_posts")
      .select("post_id, series:series!inner(root:posts!series_root_post_id_fkey(id,title,source_type,source_meta,status))")
      .in("post_id", posts.map((post) => post.id))
      .order("series_id")
      .overrideTypes<{
        post_id: string;
        series: { root: Pick<Post, "id" | "title" | "source_type" | "source_meta" | "status"> | null };
      }[], { merge: false }>()
    : { data: [], error: null };
  if (referenceError) console.error("Failed to query timeline references:", referenceError.message);

  const referencesByPost = new Map<string, NonNullable<Post["series_references"]>>();
  for (const reference of references ?? []) {
    const root = reference.series.root;
    if (root?.status !== "published") continue;
    const roots = referencesByPost.get(reference.post_id) ?? [];
    if (!roots.some(({ id }) => id === root.id)) {
      roots.push({ id: root.id, title: getPostDisplayTitle({ ...root, content: "" }) });
      referencesByPost.set(reference.post_id, roots);
    }
  }
  for (const post of posts) {
    const roots = referencesByPost.get(post.id);
    if (roots) post.series_references = roots;
  }

  // Fetch distinct tags lightly
  let tagQuery = supabase.from("posts").select("tags");
  if (!includeDrafts) {
    tagQuery = tagQuery.eq("status", "published");
  }
  const { data: tagRows } = await tagQuery.limit(100);
  const availableTags = Array.from(
    new Set(
      ((tagRows || []) as Array<{ tags?: string[] }>).flatMap(
        (r) => r.tags || []
      )
    )
  ).sort();

  return {
    posts,
    hasMore,
    availableTags,
    isDemo: false,
  };
}

export async function getPostById(
  id: string,
  isOwner: boolean
): Promise<{ post: Post | null; isDemo: boolean }> {
  if (!isSupabaseConfigured()) {
    const found = DEMO_POSTS.find((p) => p.id === id) ?? null;
    if (!found) return { post: null, isDemo: true };
    if (found.status === "draft" && !isOwner) {
      return { post: null, isDemo: true };
    }
    return { post: found, isDemo: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { post: null, isDemo: true };

  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return { post: null, isDemo: false };
  }

  const post = data as Post;
  if (post.status === "draft" && !isOwner) {
    return { post: null, isDemo: false };
  }

  return { post, isDemo: false };
}

const FEED_POST_COLUMNS =
  "id, author_id, title, slug, content, source_type, source_url, source_meta, tags, status, published_at, created_at, updated_at, series_format";
const SITEMAP_BATCH_SIZE = 500;
const SITEMAP_MAX_POSTS = 50_000;

export interface SitemapPostEntry {
  id: string;
  published_at: string | null;
  updated_at: string;
  created_at: string;
}

function getPublishedSortTime(post: Pick<Post, "published_at" | "created_at">): number {
  const timestamp = Date.parse(post.published_at || post.created_at);
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

export async function getPublishedPostsForFeed(limit = 50): Promise<Post[]> {
  if (!isSupabaseConfigured()) {
    return DEMO_POSTS.filter((p) => p.status === "published")
      .slice()
      .sort((a, b) => getPublishedSortTime(b) - getPublishedSortTime(a))
      .slice(0, limit);
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    throw new Error("Public Supabase client is unavailable.");
  }

  const { data, error } = await supabase
    .from("posts")
    .select(FEED_POST_COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Failed to query posts for RSS feed:", error.message);
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as Post[];
}

export async function getPublishedPostsForSitemap(): Promise<SitemapPostEntry[]> {
  if (!isSupabaseConfigured()) {
    return DEMO_POSTS.filter((p) => p.status === "published").map(
      ({ id, published_at, updated_at, created_at }) => ({
        id,
        published_at,
        updated_at,
        created_at,
      })
    );
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    throw new Error("Public Supabase client is unavailable.");
  }

  const entries: SitemapPostEntry[] = [];
  for (let start = 0; start < SITEMAP_MAX_POSTS; start += SITEMAP_BATCH_SIZE) {
    const end = Math.min(start + SITEMAP_BATCH_SIZE - 1, SITEMAP_MAX_POSTS - 1);
    const { data, error } = await supabase
      .from("posts")
      .select("id, published_at, updated_at, created_at")
      .eq("status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(start, end);

    if (error) {
      console.error("Failed to query posts for sitemap:", error.message);
      throw new Error(error.message);
    }

    const rows = (data ?? []) as SitemapPostEntry[];
    entries.push(...rows);
    if (rows.length < SITEMAP_BATCH_SIZE) break;
  }

  return entries;
}
