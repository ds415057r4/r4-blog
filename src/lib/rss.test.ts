import { describe, expect, it } from "vitest";
import type { Post } from "@/types/post";
import { buildRssXml, escapeXml, toRfc822Date } from "./rss";

function makePost(overrides: Partial<Post> = {}): Post {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    author_id: "00000000-0000-4000-8000-000000000001",
    title: "첫 번째 글",
    slug: "first-post",
    content: "본문 내용입니다.",
    source_type: "text",
    source_url: null,
    source_meta: {},
    tags: ["blog", "rss"],
    status: "published",
    published_at: "2026-12-10T11:30:00Z",
    created_at: "2026-12-10T11:30:00Z",
    updated_at: "2026-12-10T11:30:00Z",
    ...overrides,
  };
}

describe("RSS builder", () => {
  it("escapes XML special characters and strips invalid control characters", () => {
    expect(escapeXml(`A & B <tag> "quote" 'single'\u0000\u0007\u001F\n`)).toBe(
      "A &amp; B &lt;tag&gt; &quot;quote&quot; &apos;single&apos;\n"
    );
  });

  it("formats valid ISO dates to RFC 822 UTC strings", () => {
    expect(toRfc822Date("2026-12-10T11:30:00Z")).toBe("Thu, 10 Dec 2026 11:30:00 GMT");
    expect(toRfc822Date("invalid-date")).toBeNull();
    expect(toRfc822Date(null)).toBeNull();
  });

  it("renders valid RSS 2.0 XML and filters out non-published posts", () => {
    const xml = buildRssXml({
      siteTitle: "kdh & log",
      siteDescription: "설명 <테스트>",
      siteUrl: "https://blog.example.com",
      posts: [
        makePost({
          id: "pub-1",
          title: '제목 <특수> & "문자"',
          tags: ["nextjs", "  ", "seo"],
        }),
        makePost({
          id: "draft-1",
          title: "비공개 초안",
          status: "draft",
        }),
      ],
    });

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain("<title>kdh &amp; log</title>");
    expect(xml).toContain("<description>설명 &lt;테스트&gt;</description>");
    expect(xml).toContain("<language>ko</language>");
    expect(xml).toContain(
      '<atom:link href="https://blog.example.com/rss.xml" rel="self" type="application/rss+xml" />'
    );
    expect(xml).toContain("<lastBuildDate>Thu, 10 Dec 2026 11:30:00 GMT</lastBuildDate>");
    expect(xml).toContain("<title>제목 &lt;특수&gt; &amp; &quot;문자&quot;</title>");
    expect(xml).toContain("<link>https://blog.example.com/posts/pub-1</link>");
    expect(xml).toContain('<guid isPermaLink="true">https://blog.example.com/posts/pub-1</guid>');
    expect(xml).toContain("<pubDate>Thu, 10 Dec 2026 11:30:00 GMT</pubDate>");
    expect(xml).toContain("<category>nextjs</category>");
    expect(xml).toContain("<category>seo</category>");
    expect(xml).not.toContain("<category>  </category>");
    expect(xml).not.toContain("비공개 초안");
    expect(xml).not.toContain("draft-1");
  });

  it("omits lastBuildDate and items when there are no published posts", () => {
    const xml = buildRssXml({
      siteTitle: "kdh-blog",
      siteDescription: "블로그 설명",
      siteUrl: "https://blog.example.com",
      posts: [],
    });

    expect(xml).not.toContain("<lastBuildDate>");
    expect(xml).not.toContain("<item>");
  });
});
