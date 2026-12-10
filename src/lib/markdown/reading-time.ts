export interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

export function estimateReadingMinutes(markdown: string): number {
  if (!markdown.trim()) return 1;

  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_\-|~]/g, " ");

  const koreanChars = (cleaned.match(/[\uAC00-\uD7A3]/g) || []).length;
  const nonKoreanWords = cleaned
    .replace(/[\uAC00-\uD7A3]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const minutes = koreanChars / 450 + nonKoreanWords / 220;
  return Math.max(1, Math.ceil(minutes));
}

function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
}

export function extractHeadings(markdown: string): HeadingItem[] {
  const lines = markdown.split("\n");
  const headings: HeadingItem[] = [];
  const slugCounts = new Map<string, number>();

  let inFence = false;
  let fenceChar = "";

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
      } else if (fenceChar === marker) {
        inFence = false;
        fenceChar = "";
      }
      continue;
    }

    if (inFence) continue;

    const match = line.match(/^(#{1,3})\s+(.+?)\s*#*\s*$/);
    if (!match) continue;

    const level = match[1].length;
    const rawText = match[2]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .trim();

    if (!rawText) continue;

    const baseSlug = slugifyHeading(rawText) || "section";
    const count = slugCounts.get(baseSlug) ?? 0;
    slugCounts.set(baseSlug, count + 1);
    const id = count === 0 ? baseSlug : `${baseSlug}-${count}`;

    headings.push({ id, text: rawText, level });
  }

  return headings;
}
