import { parseImagePost } from "@/lib/markdown/image-post";
import { cn } from "@/lib/utils";

export function ImagePostGallery({ content }: { content: string }) {
  const images = parseImagePost(content);
  if (!images.length) return null;

  return (
    <ul className={cn("grid gap-2", images.length > 1 && "grid-cols-2")}>
      {images.map(({ url, alt }, index) => (
        <li key={`${url}-${index}`} className="overflow-hidden rounded-xl bg-(--bg-surface-elevated)">
          <img
            src={url}
            alt={alt}
            loading="lazy"
            decoding="async"
            className={cn("w-full object-contain", images.length > 1 ? "aspect-square" : "max-h-128")}
          />
        </li>
      ))}
    </ul>
  );
}
