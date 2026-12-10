import { describe, expect, it } from "vitest";
import type { Post } from "@/types/post";
import { generateMarkdownExport } from "./export";

describe("generateMarkdownExport", () => {
  it("generates YAML frontmatter + content and YYYY-MM-DD filename", () => {
    const post: Post = {
      id: "12345678-aaaa-bbbb-cccc-123456789012",
      author_id: "owner-1",
      title: 'Quote "Hello" & More',
      slug: "quote-hello",
      content: "## Heading\n\nBody text.",
      source_type: "youtube",
      source_url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
      source_meta: {
        videoId: "M7lc1UVf-VE",
        title: "Sample Video",
        channelName: "Google",
      },
      display_mode: "long",
      tags: ["nextjs", "youtube"],
      status: "published",
      published_at: "2026-12-10T11:30:00Z",
      created_at: "2026-12-10T11:30:00Z",
      updated_at: "2026-12-10T11:30:00Z",
    };

    const { filename, content } = generateMarkdownExport(post);

    expect(filename).toBe("2026-12-10-quote-hello.md");
    expect(content).toContain('title: "Quote \\"Hello\\" & More"');
    expect(content).toContain("source_type: youtube");
    expect(content).toContain("display_mode: long");
    expect(content).toContain('  video_id: "M7lc1UVf-VE"');
    expect(content).toContain('  - "nextjs"');
    expect(content).toContain("## Heading\n\nBody text.");
  });
});
