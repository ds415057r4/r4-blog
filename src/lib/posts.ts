import type { Post, SourceType } from "@/types/post";
import { TIMELINE_PAGE_SIZE } from "./constants";
import { DEMO_POSTS } from "./demo-posts";
import { estimateReadingMinutes } from "./markdown/reading-time";
import { isSupabaseConfigured } from "./supabase/config";
import { createServerSupabaseClient } from "./supabase/server";

function toTimelinePost(post: Post): Post {
  if (post.display_mode === "long") {
    return {
      ...post,
      reading_minutes: estimateReadingMinutes(post.content),
      content: "",
    };
  }
  return post;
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

function sanitizePostgrestQuery(raw: string): string {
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
