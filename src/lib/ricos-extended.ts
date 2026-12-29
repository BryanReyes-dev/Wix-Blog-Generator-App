import { z } from "zod";

const short = z.string().max(1000);
const dimension = z.number().int().min(1).max(20000);
const mediaImage = z.object({ mediaId: short, width: dimension, height: dimension, altText: short });
export const extendedBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("spacer") }),
  z.object({ type: z.literal("button"), text: short, url: short, target: z.enum(["SELF", "BLANK"]) }),
  z.object({ type: z.literal("faq"), items: z.array(z.object({ question: short, answer: z.string().max(5000) })).min(1).max(30), expandOnlyOne: z.boolean() }),
  z.object({ type: z.literal("video"), mediaId: short, duration: z.number().min(0), thumbnailId: short, width: dimension, height: dimension }),
  z.object({ type: z.literal("audio"), mediaId: short, name: short, authorName: short, disableDownload: z.boolean() }),
  z.object({ type: z.literal("gallery"), items: z.array(mediaImage).min(1).max(30), columns: z.number().int().min(1).max(6) }),
  z.object({ type: z.literal("table"), rows: z.array(z.array(z.string().max(2000)).min(1).max(10)).min(1).max(30) }),
  z.object({ type: z.literal("html"), source: z.enum(["HTML", "URL"]), content: z.string().max(20000), width: dimension, height: dimension }),
]);
export type ExtendedBlock = z.infer<typeof extendedBlockSchema> & { id: string };
export type ExtendedType = ExtendedBlock["type"];
export function isExtendedBlock(block: { type: string }): block is ExtendedBlock {
  return ["spacer", "button", "faq", "video", "audio", "gallery", "table", "html"].includes(block.type);
}

export function parseExtendedBlock(value: unknown, id: string): ExtendedBlock | null {
  const result = extendedBlockSchema.safeParse(value);
  if (!result.success) return null;
  const block = result.data;
  if (block.type === "button" || (block.type === "html" && block.source === "URL")) {
    const url = block.type === "button" ? block.url : block.content;
    try {
      if (!["http:", "https:"].includes(new URL(url).protocol)) return null;
    } catch { return null; }
  }
  if (block.type === "gallery" && block.items.some((item) => !item.mediaId.trim())) return null;
  if ((block.type === "audio" || block.type === "video") && !block.mediaId.trim()) return null;
  if (block.type === "table" && block.rows.some((row) => row.length !== block.rows[0]?.length)) return null;
  return { ...block, id };
}

type Node = { type: string; nodes?: Node[]; [key: string]: unknown };
const paragraph = (text: string): Node => ({
  type: "PARAGRAPH", nodes: [{ type: "TEXT", textData: { text, decorations: [] } }],
  paragraphData: { textStyle: { textAlignment: "AUTO" } },
});
const containerData = { width: { size: "CONTENT" }, alignment: "CENTER" };
export function extendedToRicos(block: ExtendedBlock): Node {
  switch (block.type) {
    case "spacer": return { type: "PARAGRAPH" };
    case "button": return { type: "BUTTON", buttonData: { type: "LINK", text: block.text, link: { url: block.url, target: block.target }, containerData } };
    case "faq": return { type: "COLLAPSIBLE_LIST", nodes: block.items.map((item) => ({
      type: "COLLAPSIBLE_ITEM", nodes: [
        { type: "COLLAPSIBLE_ITEM_TITLE", nodes: [paragraph(item.question)] },
        { type: "COLLAPSIBLE_ITEM_BODY", nodes: [paragraph(item.answer)] },
      ],
    })), collapsibleListData: { containerData, expandOnlyOne: block.expandOnlyOne, initialExpandedItems: "NONE", direction: "LTR" } };
    case "video": return { type: "VIDEO", videoData: { containerData, video: { src: { id: block.mediaId }, duration: block.duration },
      ...(block.thumbnailId ? { thumbnail: { src: { id: block.thumbnailId }, width: block.width, height: block.height } } : {}) } };
    case "audio": return { type: "AUDIO", nodes: [], audioData: { containerData, audio: { src: { id: block.mediaId } }, name: block.name, authorName: block.authorName, disableDownload: block.disableDownload } };
    case "gallery": return { type: "GALLERY", galleryData: { containerData, items: block.items.map((item) => ({
      image: { media: { src: { id: item.mediaId }, width: item.width, height: item.height } }, altText: item.altText,
    })), options: { layout: { type: "GRID", numberOfColumns: block.columns }, item: { ratio: 1, crop: "FILL" } } } };
    case "table": return { type: "TABLE", nodes: block.rows.map((row) => ({ type: "TABLE_ROW", nodes: row.map((cell) => ({
      type: "TABLE_CELL", tableCellData: { cellStyle: { verticalAlignment: "MIDDLE" }, borderColors: {} }, nodes: [paragraph(cell)],
    })) })), tableData: { dimensions: { colsWidthRatio: block.rows[0]?.map(() => 100 / (block.rows[0]?.length || 1)) } } };
    case "html": return { type: "HTML", htmlData: { source: "HTML", ...(block.source === "URL" ? { url: block.content } : { html: block.content }),
      containerData: { width: { custom: String(block.width) }, height: { custom: String(block.height) }, alignment: "CENTER" } } };
  }
}
