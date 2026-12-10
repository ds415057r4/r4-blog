import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

const PREVIEW_LENGTH = 320;
const parser = unified().use(remarkParse).use(remarkGfm);
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const blockContainers = new Set(["root", "blockquote", "list", "listItem", "table"]);

type PreviewNode = {
  type: string;
  alt?: string | null;
  value?: string;
  children?: PreviewNode[];
};

function previewText(node: PreviewNode): string {
  switch (node.type) {
    case "definition":
    case "html":
      return "";
    case "break":
      return "\n";
    case "image":
    case "imageReference":
      return node.alt ?? "";
  }

  if (!node.children) return node.value ?? "";

  const separator = node.type === "tableRow" ? " · " : blockContainers.has(node.type) ? "\n" : "";
  return node.children.map(previewText).filter(Boolean).join(separator);
}

export function getTimelinePreview(content: string, markdown: boolean): string {
  const text = (markdown ? previewText(parser.parse(content)) : content).trim();
  let length = 0;

  for (const segment of segmenter.segment(text)) {
    if (length === PREVIEW_LENGTH) return `${text.slice(0, segment.index).trimEnd()}…`;
    length++;
  }

  return text;
}
