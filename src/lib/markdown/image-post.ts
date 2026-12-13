import { getPostImageUrl, POST_IMAGE_ROUTE } from "@/lib/supabase/post-images";

export interface PostImage {
  url: string;
  alt: string;
}

export function parseImagePost(content: string): PostImage[] {
  const images: PostImage[] = [];
  for (const line of content.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    const match = /^!\[([^\[\]\\]*)\]\((\S+)\)$/.exec(line.trim());
    if (!match) return [];
    const url = getPostImageUrl(match[2]);
    if (!url) return [];
    images.push({ url, alt: match[1] });
  }
  return images;
}

export function serializeImagePost(images: PostImage[]): string {
  return images.map(({ alt, url }) => `![${alt.replace(/[\[\]\\\r\n]/g, "")}](${url})`).join("\n\n");
}

export function containsOnlyOwnedImages(content: string, ownerId: string): boolean {
  const images = parseImagePost(content);
  return images.length > 0 &&
    images.every(({ url }) => url.startsWith(`${POST_IMAGE_ROUTE}${ownerId}/`));
}
