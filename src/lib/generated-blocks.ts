import { z } from "zod";
import type { MediaKind } from "./media-reference-types";

const text = z.string();
export const generatedBlockSchema = z.union([
  z.object({ type: z.literal("ordered_list"), items: z.array(text) }).strict(),
  z.object({ type: z.literal("divider") }).strict(),
  z.object({ type: z.literal("button"), text, url: text }).strict(),
  z.object({ type: z.literal("faq"), items: z.array(z.object({ question: text, answer: text }).strict()) }).strict(),
  z.object({ type: z.literal("table"), rows: z.array(z.array(text)) }).strict(),
  z.object({ type: z.literal("html"), content: text }).strict(),
  z.object({ type: z.literal("image"), referenceId: text, altText: text }).strict(),
  z.object({ type: z.literal("video"), referenceId: text }).strict(),
  z.object({ type: z.literal("audio"), referenceId: text }).strict(),
  z.object({ type: z.literal("gallery"), referenceIds: z.array(text) }).strict(),
]);
export type GeneratedBlock = z.infer<typeof generatedBlockSchema>;
export type RecordingAsset = {
  referenceId: string; kind: "video" | "audio"; id: string; url: string; name: string;
  width?: number; height?: number; durationSeconds?: number;
};
export const REQUIRED_BLOCKS = ["ordered_list", "divider", "button", "faq", "table", "html"] as const;

type BlockContext = { title: string; introduction: string; sections: Array<{ heading: string; body: string }> };
const recordValue = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const normalizeGeneratedBlocks = (
  value: unknown, references: Array<{ id: string; name?: string; kind?: MediaKind }>, article: BlockContext,
): { blocks: GeneratedBlock[]; repaired: number } => {
  const first = article.sections[0];
  const headings = article.sections.map((section) => section.heading.slice(0, 120));
  const images = references.filter((ref) => (ref.kind ?? "image") === "image");
  const video = references.find((ref) => ref.kind === "video");
  const audio = references.find((ref) => ref.kind === "audio");
  const defaults: GeneratedBlock[] = [
    { type: "ordered_list", items: headings },
    { type: "divider" },
    { type: "button", text: "Learn more", url: "https://example.com" },
    { type: "faq", items: [{ question: first?.heading ?? article.title, answer: (first?.body ?? article.introduction).slice(0, 5000) }] },
    { type: "table", rows: [["Section", "Summary"], ...article.sections.map((section) => [section.heading.slice(0, 120), section.body.slice(0, 300)])] },
    { type: "html", content: "<p>" + escapeHtml(article.introduction.slice(0, 1000)) + "</p>" },
    ...(images[0] ? [{ type: "image" as const, referenceId: images[0].id, altText: images[0].name ?? "Article image" },
      { type: "gallery" as const, referenceIds: images.map((image) => image.id) }] : []),
    ...(video ? [{ type: "video" as const, referenceId: video.id }] : []),
    ...(audio ? [{ type: "audio" as const, referenceId: audio.id }] : []),
  ];
  const blocks: GeneratedBlock[] = [];
  let repaired = 0;
  const fields: Record<GeneratedBlock["type"], string[]> = {
    ordered_list: ["items"], divider: [], button: ["text", "url"], faq: ["items"], table: ["rows"],
    html: ["content"], image: ["referenceId", "altText"], video: ["referenceId"], audio: ["referenceId"], gallery: ["referenceIds"],
  };
  for (const raw of Array.isArray(value) ? value.slice(0, 30) : []) {
    const item = recordValue(raw);
    const normalizedType = item.type === "HTML" ? "html" : item.type;
    if (typeof normalizedType !== "string" || !Object.hasOwn(fields, normalizedType)) { repaired++; continue; }
    const type = normalizedType as GeneratedBlock["type"];
    const cleaned: Record<string, unknown> = { type };
    for (const key of fields[type]) if (item[key] !== undefined) cleaned[key] = item[key];
    if (type === "html") {
      const htmlData = recordValue(item.htmlData);
      const content = [item.content, item.html, htmlData.html].find((value) => typeof value === "string" && value.trim());
      if (typeof content === "string") {
        const fenced = /^\s*```(?:html)?\s*\n([\s\S]*?)\n```\s*$/i.exec(content);
        const markup = fenced?.[1] ?? content;
        cleaned.content = /<[a-z][\s\S]*>/i.test(markup) ? markup : "<p>" + escapeHtml(markup) + "</p>";
      }
    }
    if (type === "faq" && Array.isArray(cleaned.items)) cleaned.items = cleaned.items.map((entry) => {
      const item = recordValue(entry);
      return { question: item.question, answer: item.answer };
    });
    if (type === "image" && (typeof cleaned.altText !== "string" || !cleaned.altText.trim())) {
      cleaned.altText = images.find((image) => image.id === cleaned.referenceId)?.name ?? "Article image";
    }
    if (type === "button" && !cleaned.url) cleaned.url = "https://example.com";
    const parsed = generatedBlockSchema.safeParse(cleaned);
    if (!parsed.success) { repaired++; continue; }
    try {
      // Validate content and references against the complete set of required defaults.
      validateGeneratedBlocks([...defaults.filter((entry) => entry.type !== type), parsed.data], references);
      blocks.push(parsed.data);
      if (JSON.stringify(cleaned) !== JSON.stringify(item)) repaired++;
    } catch { repaired++; }
  }
  for (const fallback of defaults) {
    if (!blocks.some((block) => block.type === fallback.type)) { blocks.push(fallback); repaired++; }
  }
  return { blocks: validateGeneratedBlocks(blocks, references), repaired };
};

export const validateGeneratedBlocks = (value: unknown, references: Array<{ id: string; kind?: MediaKind }>): GeneratedBlock[] => {
  const parsed = z.array(generatedBlockSchema).max(40).safeParse(value);
  if (!parsed.success) throw new Error("The generated article is missing valid structured blocks.");
  const blocks = parsed.data;
  const kinds = new Map(references.map((ref) => [ref.id, ref.kind ?? "image"]));
  const has = (type: GeneratedBlock["type"]) => blocks.some((block) => block.type === type);
  for (const type of REQUIRED_BLOCKS) if (!has(type)) throw new Error("The generated article is missing " + type + ".");
  for (const kind of ["image", "video", "audio"] as const) {
    if (references.some((ref) => (ref.kind ?? "image") === kind) && !has(kind)) throw new Error("The generated article is missing " + kind + ".");
  }
  if (references.some((ref) => (ref.kind ?? "image") === "image") && !has("gallery")) throw new Error("The generated article is missing a gallery.");
  for (const block of blocks) {
    if ((block.type === "image" || block.type === "video" || block.type === "audio") && kinds.get(block.referenceId) !== block.type) {
      throw new Error("A generated media block refers to an unavailable or mismatched file.");
    }
    if (block.type === "gallery" && (!block.referenceIds.length || block.referenceIds.length > 30 ||
      block.referenceIds.some((id) => kinds.get(id) !== "image"))) throw new Error("A generated gallery refers to unavailable images.");
    if (block.type === "ordered_list" && (!block.items.length || block.items.length > 100 || block.items.some((v) => !v.trim() || v.length > 1000))) throw new Error("A generated list is invalid.");
    if (block.type === "faq" && (!block.items.length || block.items.length > 30 || block.items.some((v) => !v.question.trim() || !v.answer.trim() || v.question.length > 1000 || v.answer.length > 5000))) throw new Error("A generated FAQ is invalid.");
    if (block.type === "table" && (!block.rows.length || block.rows.length > 30 || !block.rows[0]?.length || block.rows[0].length > 10 ||
      block.rows.some((row) => row.length !== block.rows[0]?.length || row.some((v) => v.length > 2000)))) throw new Error("A generated table is invalid.");
    if (block.type === "button") {
      let url: URL;
      try { url = new URL(block.url); } catch { throw new Error("A generated button URL is invalid."); }
      if (!["https:", "http:"].includes(url.protocol) || !block.text.trim() || block.text.length > 1000) throw new Error("A generated button is invalid.");
    }
    if (block.type === "html" && (!block.content.trim() || block.content.length > 20000)) throw new Error("A generated HTML block is invalid.");
  }
  return blocks;
};
