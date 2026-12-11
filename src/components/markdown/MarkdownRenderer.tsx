"use client";

import { Check, Copy } from "lucide-react";
import { isValidElement, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { getPostImageUrl } from "@/lib/supabase/post-images";
import { cn } from "@/lib/utils";

function extractTextFromNode(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextFromNode).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractTextFromNode(node.props.children);
  }
  return "";
}

function CodeBlock({
  children,
}: {
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  let language = "code";
  if (isValidElement<{ className?: string }>(children)) {
    const cls = children.props.className || "";
    const match = cls.match(/language-([\w-]+)/);
    if (match) language = match[1];
  }

  const handleCopy = async () => {
    const text = extractTextFromNode(children);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="not-prose print-avoid-break my-5 overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-950/[0.03] dark:border-white/[0.09] dark:bg-black/45">
      <div className="flex items-center justify-between border-b border-zinc-200/70 px-3.5 py-2 dark:border-white/[0.07]">
        <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white/80 px-2.5 py-0.5 text-[11px] text-zinc-600 transition hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-400 dark:hover:text-zinc-100 print:hidden"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              <span>복사됨</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>복사</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13.5px] leading-relaxed">
        {children}
      </pre>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
  compact?: boolean;
  className?: string;
}

export function MarkdownRenderer({
  content,
  compact = false,
  className,
}: MarkdownRendererProps) {
  if (!content.trim()) return null;

  return (
    <div
      className={cn(
        "prose prose-zinc dark:prose-invert max-w-none prose-p:whitespace-pre-line",
        "prose-headings:scroll-mt-24 prose-headings:font-semibold prose-headings:tracking-tight",
        "prose-a:text-sky-600 dark:prose-a:text-sky-400 prose-a:no-underline hover:prose-a:underline",
        "prose-blockquote:border-l-sky-400/60 prose-blockquote:bg-zinc-100/60 dark:prose-blockquote:bg-white/[0.03] prose-blockquote:rounded-r-xl prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:not-italic",
        "prose-code:before:content-none prose-code:after:content-none prose-code:rounded-md prose-code:bg-zinc-200/70 dark:prose-code:bg-white/[0.08] prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.875em]",
        compact
          ? "prose-sm leading-relaxed text-zinc-700 dark:text-zinc-300"
          : "prose-base leading-[1.82] text-zinc-800 dark:text-zinc-200",
        className
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, rehypeHighlight]}
        components={{
          pre({ children }) {
            return <CodeBlock>{children}</CodeBlock>;
          },
          a({ href, children, ...props }) {
            const isExternal =
              typeof href === "string" && /^https?:\/\//i.test(href);
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                {...props}
              >
                {children}
              </a>
            );
          },
          img({ src, alt, ...props }) {
            const imageUrl = typeof src === "string" ? getPostImageUrl(src) ?? src : src;
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={alt || ""}
                className="print-avoid-break my-4 max-h-[520px] rounded-2xl border border-zinc-200/80 object-contain dark:border-white/10"
                {...props}
              />
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
