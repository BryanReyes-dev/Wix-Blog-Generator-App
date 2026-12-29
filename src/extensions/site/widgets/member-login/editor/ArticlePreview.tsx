import type { ArticleDocument } from "../../../../../lib/article-document";
import { articleDocumentToRichContent } from "../../../../../lib/article-document";
import { RicosPreview } from "../../../../../components/RicosPreview";
import { jumpToBlock } from "./jump-to-block";
import { useMemo } from "react";

type Props = {
  document: ArticleDocument;
  title: string;
  metaDescription: string;
  sources: Array<{ id: string; title: string; url: string }>;
  device: "desktop" | "mobile";
};

const ArticlePreview = ({ document, title, metaDescription, sources, device }: Props) => {
  const preview = useMemo(() => {
    try {
      const content = articleDocumentToRichContent(document, sources);
      const blockIds = document.blocks.flatMap((block) => {
        const count = articleDocumentToRichContent({ ...document, blocks: [block] }, sources).nodes.length;
        const contentIndex = "style" in block && block.type !== "divider" && block.style.paddingTop ? 1 : 0;
        return Array.from({ length: count }, (_, index) => index === contentIndex ? block.id : null);
      });
      return { content, blockIds };
    } catch (error: unknown) {
      if (import.meta.env.DEV) console.error("Could not convert the article for preview.", error);
      return null;
    }
  }, [document, sources]);
  const frameClass = device === "mobile" ? "mx-auto w-full max-w-[390px] rounded-[2rem] border-[8px] border-slate-800" : "w-full";
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-raised)] px-4 py-3">
        <div>
          <h3 className="m-0 text-sm font-bold text-[var(--text)]">Visitor preview</h3>
          <p className="mb-0 mt-1 text-xs text-[var(--text-soft)]">Live preview of the article’s Ricos blocks.</p>
        </div>
        <span className="text-xs text-[var(--text-soft)]">{device === "mobile" ? "Mobile" : "Desktop"}</span>
      </div>
      <div className="min-w-0 overflow-x-auto bg-white">
        <div className={frameClass}>
          <article className="min-h-[560px] min-w-0 bg-white px-6 py-8 text-slate-800 sm:py-10"
            style={{ color: document.appearance.bodyColor, fontFamily: document.appearance.bodyFontFamily }}>
            <div className="mx-auto w-full min-w-0 max-w-[740px]">
              <h1 className="mb-4 break-words font-bold leading-tight tracking-tight"
                style={{ color: document.appearance.headingColor, fontFamily: document.appearance.headingFontFamily, fontSize: Math.min(42, document.appearance.headingFontSize + 8) + "px" }}>{title || "Your article title"}</h1>
              {metaDescription && <p className="mb-8 text-sm leading-6 text-slate-500">{metaDescription}</p>}
              <div className="min-w-0 break-words text-base leading-8">
                {preview ? <RicosPreview content={preview.content} isMobile={device === "mobile"}
                  navigation={{ blockIds: preview.blockIds, onJump: jumpToBlock }}/> : document.blocks.map((block) => {
                  const content = (() => {
                    try {
                      const normalizedRichContent = articleDocumentToRichContent({ ...document, blocks: [block] }, sources);
                      return <RicosPreview content={normalizedRichContent} isMobile={device === "mobile"}/>;
                    } catch (error: unknown) {
                      if (import.meta.env.DEV) console.error("Could not preview block " + block.id, error);
                      return <p role="status">Complete this block to preview it.</p>;
                    }
                  })();
                  return <div key={block.id} data-preview-block-id={block.id} className="relative flow-root">
                    <button type="button" aria-label="Jump to block in editor" title="Jump to block in editor"
                      className="absolute left-[-24px] top-1/2 -translate-y-1/2 bg-blue-700 px-1 text-xs leading-6 text-white opacity-60 hover:opacity-100 focus:opacity-100"
                      style={{ width: 22, clipPath: "polygon(35% 0, 100% 0, 100% 100%, 35% 100%, 0 50%)" }}
                      onClick={(event) => jumpToBlock(event.currentTarget, block.id)}>◀</button>
                    {content}
                  </div>;
                })}
              </div>
            </div>
          </article>
        </div>
      </div>
      <p className="m-0 border-t border-[var(--border)] px-4 py-2 text-xs leading-5 text-[var(--text-soft)]">
        The Wix site theme and final Blog template may differ from this content preview.
      </p>
    </div>
  );
};

export default ArticlePreview;
