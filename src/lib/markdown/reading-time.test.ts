import { describe, expect, it } from "vitest";
import { estimateReadingMinutes, extractHeadings } from "./reading-time";

describe("reading-time and TOC helpers", () => {
  it("estimates at least 1 minute and scales for long text", () => {
    expect(estimateReadingMinutes("짧은 생각")).toBe(1);
    const longKorean = "가나다라마바사아자차카타파하 ".repeat(120);
    expect(estimateReadingMinutes(longKorean)).toBeGreaterThanOrEqual(3);
  });

  it("extracts headings while ignoring fenced code blocks and deduplicating slugs", () => {
    const md = `# Intro
## Overview
\`\`\`bash
# comment inside bash fence
## not a heading
\`\`\`
## Overview
### Deep Dive`;

    const headings = extractHeadings(md);
    expect(headings).toEqual([
      { id: "intro", text: "Intro", level: 1 },
      { id: "overview", text: "Overview", level: 2 },
      { id: "overview-1", text: "Overview", level: 2 },
      { id: "deep-dive", text: "Deep Dive", level: 3 },
    ]);
  });
});
