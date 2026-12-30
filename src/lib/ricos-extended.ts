import { z } from "zod";
import type { VideoData, TableData, TableCellData, CollapsibleListData, ButtonData, AudioData, GalleryData, HTMLData, ImageData } from "@wix/auto_sdk_blog_draft-posts";
import { fittedImageContainer } from "./ricos-image-layout.ts";

const short = z.string().max(1000);
const dimension = z.number().int().min(1).max(20000);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const alignment = z.enum(["LEFT", "CENTER", "RIGHT", "JUSTIFY"]);
const mediaImage = z.object({ mediaId: short, width: dimension, height: dimension, altText: short, url: short.optional(), name: short.optional() });
const cell = z.object({
  text: z.string().max(2000),
  alignment: alignment.optional(),
  backgroundColor: color.optional(),
  borderColor: color.optional(),
  borderWidth: z.number().min(0).max(20).optional(),
  image: mediaImage.optional(),
});
export type TableCell = z.infer<typeof cell>;
export const tableCell = (value: string | TableCell): TableCell => typeof value === "string" ? { text: value } : value;

export const extendedBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("spacer") }),
  z.object({ type: z.literal("button"), text: short, url: short, target: z.enum(["SELF", "BLANK"]),
    alignment: z.enum(["LEFT", "CENTER", "RIGHT"]).optional(), textWrap: z.boolean().optional() }),
  z.object({ type: z.literal("faq"), items: z.array(z.object({ question: short, answer: z.string().max(5000) })).min(1).max(30), expandOnlyOne: z.boolean(),
    initialExpandedItems: z.enum(["NONE", "FIRST", "ALL"]).optional(), direction: z.enum(["LTR", "RTL"]).optional(), isQapageData: z.boolean().optional() }),
  z.object({ type: z.literal("video"), mediaId: short, duration: z.number().min(0), thumbnailId: short, width: dimension, height: dimension,
    autoPlay: z.boolean().optional(), url: short.optional(), name: short.optional(), thumbnailUrl: short.optional(), thumbnailName: short.optional() }),
  z.object({ type: z.literal("audio"), mediaId: short, name: short, authorName: short, disableDownload: z.boolean(), url: short.optional() }),
  z.object({ type: z.literal("gallery"), items: z.array(mediaImage).min(1).max(30), columns: z.number().int().min(1).max(6),
    layout: z.enum(["GRID", "MASONRY", "SLIDER"]).optional() }),
  z.object({ type: z.literal("table"), rows: z.array(z.array(z.union([z.string().max(2000), cell])).min(1).max(10)).min(1).max(30),
    backgroundColor: color.optional(), borderColor: color.optional(), borderWidth: z.number().min(0).max(20).optional() }),
  z.object({ type: z.literal("html"), source: z.enum(["HTML", "URL"]), content: z.string().max(20000), width: dimension, height: dimension }),
]);
export type ExtendedBlock = z.infer<typeof extendedBlockSchema> & { id: string };
export type ExtendedType = ExtendedBlock["type"];
export type BlockUpload = { id: string; url: string; name: string; width?: number; height?: number; durationSeconds?: number };
export const applyVideoUpload = (block: Extract<ExtendedBlock, { type: "video" }>, media: BlockUpload): typeof block => ({
  ...block, mediaId: media.id, url: media.url, name: media.name, duration: media.durationSeconds ?? 0,
  width: media.width ?? 1280, height: media.height ?? 720,
});
export const applyThumbnailUpload = (block: Extract<ExtendedBlock, { type: "video" }>, media: Required<Pick<BlockUpload, "id" | "url" | "name" | "width" | "height">>): typeof block => ({
  ...block, thumbnailId: media.id, thumbnailUrl: media.url, thumbnailName: media.name, width: media.width, height: media.height,
});
export const applyGalleryUpload = (block: Extract<ExtendedBlock, { type: "gallery" }>, index: number, media: Required<Pick<BlockUpload, "id" | "url" | "name" | "width" | "height">>): typeof block => ({
  ...block, items: block.items.map((item, i) => i === index ? { ...item, mediaId: media.id, url: media.url, name: media.name, width: media.width, height: media.height } : item),
});
export const isExtendedBlock = (block: { type: string }): block is ExtendedBlock =>
  ["spacer", "button", "faq", "video", "audio", "gallery", "table", "html"].includes(block.type);

export const parseExtendedBlock = (value: unknown, id: string): ExtendedBlock | null => {
  const result = extendedBlockSchema.safeParse(value);
  if (!result.success) return null;
  const block = result.data;
  if (block.type === "html" && !block.content.trim()) return null;
  if (block.type === "button" || (block.type === "html" && block.source === "URL")) {
    const url = block.type === "button" ? block.url : block.content;
    try {
      if (!["http:", "https:"].includes(new URL(url).protocol)) return null;
    } catch { return null; }
  }
  if (block.type === "gallery" && block.items.some((item) => !item.mediaId.trim())) return null;
  if ((block.type === "audio" || block.type === "video") && !block.mediaId.trim()) return null;
  if (block.type === "table" && block.rows.some((row) => row.length !== block.rows[0]?.length)) return null;
  if (block.type === "button") {
    return { ...block, id, alignment: block.alignment ?? "CENTER", textWrap: block.textWrap ?? false };
  }
  return { ...block, id };
};

type Node = { type: string; nodes?: Node[]; [key: string]: unknown };
type TextParagraph = (text: string, alignment?: "LEFT" | "CENTER" | "RIGHT" | "JUSTIFY") => Node;
const paragraph: TextParagraph = (text, alignment) => ({
  type: "PARAGRAPH", nodes: [{ type: "TEXT", textData: { text, decorations: [] } }],
  paragraphData: { textStyle: { textAlignment: alignment ?? "AUTO" } },
});
const containerData = { width: { size: "CONTENT" as const }, alignment: "CENTER" as const };
const borders = (colorValue?: string, width?: number): Pick<TableCellData, "borderColors" | "borderWidths"> => ({
  ...(colorValue ? { borderColors: { top: colorValue, right: colorValue, bottom: colorValue, left: colorValue } } : {}),
  ...(width !== undefined ? { borderWidths: { top: width, right: width, bottom: width, left: width } } : {}),
});

export const extendedToRicos = (block: ExtendedBlock, textParagraph: TextParagraph = paragraph): Node => {
  switch (block.type) {
    case "spacer": return { type: "PARAGRAPH" };
    case "button": return { type: "BUTTON", buttonData: { type: "LINK", text: block.text, link: { url: block.url, target: block.target },
      containerData: { ...containerData, alignment: block.alignment ?? "CENTER", textWrap: block.textWrap ?? false } } satisfies ButtonData };
    case "faq": {
      const collapsibleListData = { containerData, expandOnlyOne: block.expandOnlyOne, initialExpandedItems: block.initialExpandedItems ?? "NONE",
        direction: block.direction ?? "LTR", ...(block.isQapageData !== undefined ? { isQapageData: block.isQapageData } : {}) } satisfies CollapsibleListData;
      return { type: "COLLAPSIBLE_LIST", nodes: block.items.map((item) => ({
        type: "COLLAPSIBLE_ITEM", nodes: [
          { type: "COLLAPSIBLE_ITEM_TITLE", nodes: [textParagraph(item.question)] },
          { type: "COLLAPSIBLE_ITEM_BODY", nodes: [textParagraph(item.answer)] },
        ],
      })), collapsibleListData };
    }
    case "video": {
      const videoData = { containerData, video: { src: { id: block.mediaId }, duration: block.duration },
        ...(block.thumbnailId ? { thumbnail: { src: { id: block.thumbnailId }, width: block.width, height: block.height } } : {}),
        options: { autoPlay: block.autoPlay ?? false, showControls: true } } satisfies VideoData;
      return { type: "VIDEO", videoData };
    }
    case "audio": return { type: "AUDIO", nodes: [], audioData: { containerData, audio: { src: { id: block.mediaId } }, name: block.name, authorName: block.authorName, disableDownload: block.disableDownload } satisfies AudioData };
    case "gallery": return { type: "GALLERY", galleryData: { containerData, items: block.items.map((item) => ({
      image: { media: { src: { id: item.mediaId }, width: item.width, height: item.height } }, altText: item.altText,
    })), options: { layout: { type: block.layout ?? "GRID", numberOfColumns: block.columns }, item: { ratio: 1, crop: "FILL" } } } satisfies GalleryData };
    case "table": {
      const tableData = { dimensions: { colsWidthRatio: block.rows[0]?.map(() => 100 / (block.rows[0]?.length || 1)) } } satisfies TableData;
      return { type: "TABLE", nodes: block.rows.map((row) => ({ type: "TABLE_ROW", nodes: row.map((raw) => {
        const value = tableCell(raw);
        const backgroundColor = value.backgroundColor ?? block.backgroundColor;
        const tableCellData = { cellStyle: { verticalAlignment: "MIDDLE", ...(backgroundColor ? { backgroundColor } : {}) },
          ...borders(value.borderColor ?? block.borderColor, value.borderWidth ?? block.borderWidth) } satisfies TableCellData;
        const image = value.image;
        return { type: "TABLE_CELL", tableCellData, nodes: [
          textParagraph(value.text, value.alignment),
          ...(image ? [{ type: "IMAGE", imageData: { image: { src: { id: image.mediaId }, width: image.width, height: image.height },
            altText: image.altText, containerData: fittedImageContainer(image, "CONTENT", "CENTER", false) } satisfies ImageData }] : []),
        ] };
      }) })), tableData };
    }
    case "html": return { type: "HTML", htmlData: { source: "HTML", autoHeight: false, ...(block.source === "URL" ? { url: block.content } : { html: block.content }),
      containerData: { width: { custom: String(block.width) }, height: { custom: String(block.height) }, alignment: "CENTER" } } satisfies HTMLData };
  }
};
