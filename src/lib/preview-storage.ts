import type { ArticleAppearance, RicosNode } from "./article-document";
import type { PreviewContent } from "./preview-content";

export type StoredPreview = {
  title: string;
  metaDescription: string;
  appearance: ArticleAppearance;
  richContent: { nodes: RicosNode[] };
};

export const previewStorageKey = (id: string) => "nyfg-preview:" + id;
export const previewReadyMessage = "nyfg-preview-ready";
export const previewContentMessage = "nyfg-preview-content";

export const toStoredPreview = (preview: PreviewContent): StoredPreview => ({
  title: preview.title,
  metaDescription: preview.metaDescription,
  appearance: preview.appearance,
  richContent: { nodes: preview.nodes },
});

export const parseStoredPreview = (value: string): StoredPreview | null => {
  try {
    const parsed = JSON.parse(value) as StoredPreview;
    return parsed && typeof parsed.title === "string" && Array.isArray(parsed.richContent?.nodes) ? parsed : null;
  } catch { return null; }
};
