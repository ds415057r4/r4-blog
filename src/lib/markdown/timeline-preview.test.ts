import { describe, expect, it } from "vitest";
import { getTimelinePreview } from "./timeline-preview";

describe("getTimelinePreview", () => {
  it("keeps short plain text and its line breaks", () => {
    const body = "첫 줄\n**있는 그대로** 두 번째 줄";
    expect(getTimelinePreview(body, false)).toBe(body);
  });

  it("uses readable text and omits link destinations and markup", () => {
    const body = "# 제목\n\n**생각**을 [기록](https://example.com)합니다.\n\n![사진](/private/image.png)";
    expect(getTimelinePreview(body, true)).toBe("제목\n생각을 기록합니다.\n사진");
    expect(getTimelinePreview("  \n", true)).toBe("");
  });

  it("only appends an ellipsis when cutting off text and keeps complete graphemes", () => {
    const exact = "한".repeat(319) + "👩🏽‍💻";
    expect(getTimelinePreview(exact, false)).toBe(exact);
    expect(getTimelinePreview(exact + "다음", false)).toBe(exact + "…");
  });
});
