import type { ArticleAppearance, ArticleDocument, CitationSource, RicosNode } from "./article-document.ts";
import { articleDocumentToRichContent, articlePreviewMediaUrls } from "./article-document.ts";

export type PreviewContent = { title: string; metaDescription: string; nodes: RicosNode[]; mediaUrls: Record<string, string>; appearance: ArticleAppearance };

export const createPreviewContent = (document: ArticleDocument, title: string, metaDescription: string, sources: CitationSource[]): PreviewContent => ({
  title,
  metaDescription,
  nodes: articleDocumentToRichContent(document, sources).nodes,
  mediaUrls: articlePreviewMediaUrls(document),
  appearance: document.appearance,
});
