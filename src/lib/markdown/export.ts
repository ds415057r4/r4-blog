import type { Post } from "@/types/post";
import { getPostDisplayTitle, slugify } from "@/lib/utils";

function yamlString(value: string): string {
  const escaped = value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, "\\n");
  return `"${escaped}"`;
}

function summarizeSourceMeta(post: Post): Record<string, string | number> {
  const meta = post.source_meta as Record<string, unknown> | undefined;
  if (!meta || typeof meta !== "object") return {};

  const summary: Record<string, string | number> = {};

  if (post.source_type === "youtube") {
    if (typeof meta.videoId === "string" && meta.videoId)
      summary.video_id = meta.videoId;
    if (typeof meta.title === "string" && meta.title)
      summary.video_title = meta.title;
    if (typeof meta.channelName === "string" && meta.channelName)
      summary.channel = meta.channelName;
  } else if (post.source_type === "twitter") {
    if (typeof meta.authorName === "string" && meta.authorName)
      summary.author = meta.authorName;
    if (typeof meta.authorHandle === "string" && meta.authorHandle)
      summary.handle = `@${meta.authorHandle.replace(/^@/, "")}`;
    if (typeof meta.tweetText === "string" && meta.tweetText)
      summary.tweet_text = meta.tweetText;
  } else if (post.source_type === "github") {
    if (typeof meta.kind === "string" && meta.kind) summary.kind = meta.kind;
    if (typeof meta.owner === "string" && typeof meta.repo === "string") {
      summary.repository = `${meta.owner}/${meta.repo}`;
    }
    if (typeof meta.title === "string" && meta.title)
      summary.item_title = meta.title;
    if (typeof meta.language === "string" && meta.language)
      summary.language = meta.language;
    if (typeof meta.stars === "number") summary.stars = meta.stars;
    if (typeof meta.state === "string" && meta.state)
      summary.state = meta.state;
  }

  return summary;
}

export function generateMarkdownExport(post: Post): {
  filename: string;
  content: string;
} {
  const title = getPostDisplayTitle(post);
  const dateSource = post.published_at || post.created_at;
  const parsedDate = new Date(dateSource);
  const datePrefix = Number.isNaN(parsedDate.getTime())
    ? new Date().toISOString().slice(0, 10)
    : parsedDate.toISOString().slice(0, 10);

  const rawSlug = post.slug?.trim() || slugify(title) || post.id.slice(0, 8);
  const safeSlug = rawSlug.replace(/[/\\?%*:|"<>]/g, "-");
  const filename = `${datePrefix}-${safeSlug}.md`;

  const lines: string[] = ["---"];
  lines.push(`title: ${yamlString(title)}`);
  lines.push(`date: ${yamlString(dateSource)}`);
  lines.push(`source_type: ${post.source_type}`);
  if (post.source_url) {
    lines.push(`source_url: ${yamlString(post.source_url)}`);
  }

  const metaSummary = summarizeSourceMeta(post);
  const metaKeys = Object.keys(metaSummary);
  if (metaKeys.length > 0) {
    lines.push("source_meta:");
    for (const key of metaKeys) {
      const val = metaSummary[key];
      lines.push(
        `  ${key}: ${typeof val === "number" ? val : yamlString(String(val))}`
      );
    }
  }

  lines.push(`display_mode: ${post.display_mode}`);
  lines.push(`status: ${post.status}`);

  if (post.tags.length > 0) {
    lines.push("tags:");
    for (const tag of post.tags) {
      lines.push(`  - ${yamlString(tag)}`);
    }
  } else {
    lines.push("tags: []");
  }

  lines.push("---", "");
  lines.push(post.content || "");
  if (!post.content.endsWith("\n")) {
    lines.push("");
  }

  return {
    filename,
    content: lines.join("\n"),
  };
}
