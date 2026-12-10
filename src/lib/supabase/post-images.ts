import { getSupabaseConfig } from "./config";

export const POST_IMAGE_BUCKET = "post-images";
export const POST_IMAGE_ROUTE = "/api/post-images/";

const LEGACY_IMAGE_ROUTE = `/storage/v1/object/public/${POST_IMAGE_BUCKET}/`;
const OWNER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FILENAME = /^[A-Za-z0-9_-]+\.[A-Za-z0-9]+$/;

export function getPostImageObjectPath(owner: string, filename: string): string | null {
  return OWNER_ID.test(owner) && FILENAME.test(filename) ? `${owner}/${filename}` : null;
}

export function getPostImageUrl(source: string): string | null {
  let objectPath: string;
  if (source.startsWith(POST_IMAGE_ROUTE)) {
    objectPath = source.slice(POST_IMAGE_ROUTE.length);
  } else {
    const config = getSupabaseConfig();
    if (!config) return null;

    try {
      const url = new URL(source);
      if (url.origin !== new URL(config.url).origin || !url.pathname.startsWith(LEGACY_IMAGE_ROUTE)) {
        return null;
      }
      objectPath = url.pathname.slice(LEGACY_IMAGE_ROUTE.length);
    } catch {
      return null;
    }
  }

  const [owner, filename, extra] = objectPath.split("/");
  if (!owner || !filename || extra !== undefined) return null;
  const path = getPostImageObjectPath(owner, filename);
  return path ? `${POST_IMAGE_ROUTE}${path}` : null;
}

export function resolveExportedPostImages(markdown: string, origin: string): string {
  return markdown.replace(/(?:https?:\/\/|\/api\/post-images\/)[^\s()<>"']+/g, (source) => {
    const path = getPostImageUrl(source);
    return path ? new URL(path, origin).href : source;
  });
}
