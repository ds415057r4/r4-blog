import { CornerDownRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Post } from "@/types/post";

interface SeriesReferencesProps {
  references: NonNullable<Post["series_references"]>;
  children?: ReactNode;
}

export function SeriesReferences({ references, children }: SeriesReferencesProps) {
  if (references.length === 0) return null;

  return (
    <div role="group" aria-label="기준 글" className="relative mb-3 flex items-start gap-2">
      {children}
      <span className="flex size-5 shrink-0 items-center justify-center text-(--text-secondary)">
        <CornerDownRight aria-hidden="true" className="size-3.5" />
      </span>
      <div className="flex min-w-0 flex-wrap gap-x-2 gap-y-1">
        {references.map((root) => (
          <Link
            key={root.id}
            href={`/posts/${root.id}`}
            className="min-w-0 wrap-break-word text-sm leading-5 font-semibold text-(--text-primary) underline decoration-(--border-hairline) underline-offset-4 hover:decoration-current"
          >
            {root.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
