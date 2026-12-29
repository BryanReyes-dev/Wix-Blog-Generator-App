import { useRef, useState, type ChangeEvent } from "react";
import type { ArticleBlock, ArticleDocument, ArticleMedia, ImageBlock } from "../../../../../lib/article-document";
import type { ArticleDocumentAction } from "./article-document-reducer";
import AppearancePanel from "./AppearancePanel";
import EditorBlock from "./EditorBlock";
import { EditorIcon } from "./EditorIcon";
import type { ExtendedType } from "../../../../../lib/ricos-extended";
import { newExtendedBlock } from "./ExtendedBlockFields";

type Props = {
  value: ArticleDocument;
  dispatch: (action: ArticleDocumentAction) => void;
  onUploadImage: (file: File) => Promise<ArticleMedia>;
  reportStatus: (message: string, kind?: "info" | "error" | "success") => void;
  disabled?: boolean;
};

type NewBlockType = "heading" | "paragraph" | "list" | "quote" | "divider" | "image" | ExtendedType | "ordered";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  throw new Error("This browser cannot create a secure block ID. Update your browser and try again.");
}

function emptyBlock(type: Exclude<NewBlockType, "image">): ArticleBlock {
  const style = { backgroundColor: "", paddingTop: 0, paddingBottom: 0, fontFamily: "", fontSize: 0, color: "", textAlignment: "INHERIT" as const };
  const id = createId();
  switch (type) {
    case "heading": return { id, type, level: 2, text: "New section", style };
    case "paragraph": return { id, type, text: "", style };
    case "list": return { id, type, items: ["First item", "Second item"], style };
    case "quote": return { id, type, text: "", style };
    case "divider": return { id, type, style };
    case "ordered": return { id, type: "list", ordered: true, items: ["First item", "Second item"], style };
    default: return newExtendedBlock(type, id);
  }
}

export default function ArticleEditor({ value, dispatch, onUploadImage, reportStatus, disabled = false }: Props) {
  const [newBlockType, setNewBlockType] = useState<NewBlockType>("paragraph");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const updateBlock = (index: number, next: ArticleBlock) => {
    dispatch({ type: "update_block", index, block: next });
  };

  const removeBlock = (index: number) => {
    if (value.blocks.length <= 1) {
      reportStatus("Keep at least one content block in the article.", "error");
      return;
    }
    dispatch({ type: "remove_block", index });
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    dispatch({ type: "move_block", from: index, to: index + direction });
  };

  const addBlock = () => {
    if (newBlockType === "image") {
      fileInputRef.current?.click();
      return;
    }
    dispatch({ type: "add_block", block: emptyBlock(newBlockType) });
    setNewBlockType("paragraph");
  };

  const addBlockBelow = (index: number, type: NewBlockType) => {
    if (type === "image") {
      fileInputRef.current?.click();
      return;
    }
    dispatch({ type: "add_block", block: emptyBlock(type), index: index + 1 });
  };

  const handleImageFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadingImage(true);
    reportStatus("Uploading the original image to Wix Media Manager…");
    try {
      const media = await onUploadImage(file);
      const imageBlock: ImageBlock = {
        id: createId(),
        type: "image",
        media,
        altText: "",
        caption: "",
        alignment: "CENTER",
        width: "CONTENT",
        textWrap: false,
      };
      dispatch({ type: "add_block", block: imageBlock });
      reportStatus("Image uploaded and ready. It has been added to the article.", "success");
    } catch (error) {
      reportStatus(error instanceof Error ? error.message : "The image could not be uploaded.", "error");
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <div className="grid min-w-0 gap-4">
      <AppearancePanel value={value.appearance} onChange={(appearance) => dispatch({ type: "update_appearance", appearance })}/>
      <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="m-0 text-base font-bold text-[var(--text)]">Article structure</h3>
          <p className="mb-0 mt-1 text-xs text-[var(--text-soft)]">{value.blocks.length} blocks · edit, reorder, and style each section</p>
        </div>
        <div className="flex min-w-0 gap-2">
          <label className="sr-only" htmlFor="article-add-block">Block type to add</label>
          <select id="article-add-block" className="min-h-10 min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-raised)] px-2 text-base text-[var(--text)] sm:flex-none" value={newBlockType} onChange={(event) => setNewBlockType(event.target.value as NewBlockType)} disabled={disabled || uploadingImage}>
            <option value="paragraph">Paragraph</option><option value="heading">Heading</option><option value="list">Bullet list</option><option value="quote">Quote</option><option value="divider">Divider</option><option value="image">Image / GIF</option>
            <option value="ordered">Numbered list</option><option value="spacer">Paragraph spacer</option><option value="button">Button</option><option value="faq">Expandable FAQ</option>
            <option value="video">Video</option><option value="audio">Audio</option><option value="gallery">Gallery</option><option value="table">Table</option><option value="html">HTML embed</option>
          </select>
          <button type="button" title="Add selected block type" onClick={addBlock} disabled={disabled || uploadingImage} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-text)] disabled:opacity-50">
            <EditorIcon name="plus" size={16}/><span>{uploadingImage ? "Uploading…" : "Add block"}</span>
          </button>
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif" className="sr-only" aria-label="Choose an image or GIF to insert" onChange={(event) => void handleImageFile(event)}/>
        </div>
      </div>
      <div className="grid min-w-0 gap-3">
        {value.blocks.map((block, index) => (
          <EditorBlock
            key={block.id}
            block={block}
            index={index}
            total={value.blocks.length}
            onChange={(next) => updateBlock(index, next)}
            onMove={(direction) => moveBlock(index, direction)}
            onRemove={() => removeBlock(index)}
            onAddBlock={(type) => addBlockBelow(index, type)}
          />
        ))}
      </div>
      <p className="m-0 text-xs leading-5 text-[var(--text-soft)]">
        Images and GIFs retain their original format. Add a paragraph spacer for vertical space.
      </p>
    </div>
  );
}
