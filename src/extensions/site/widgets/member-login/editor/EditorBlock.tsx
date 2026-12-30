import { useRef, useState } from "react";
import { tableCell } from "../../../../../lib/ricos-extended";
import type { ArticleBlock, BlockStyle, ImageBlock } from "../../../../../lib/article-document";
import type { NewBlockType } from "./ArticleEditor";
import { applyImageUpload } from "../../../../../lib/article-document";
import { uploadOriginalImage } from "../lib/article-media-upload";
import BlockMediaField from "./BlockMediaField";
import { Button, Card, Input, Textarea } from "../components/ui";
import { cx } from "../lib/styles";
import { EditorIcon } from "./EditorIcon";
import ExtendedBlockFields, { ExtendedStyleControls } from "./ExtendedBlockFields";
import FormattedTextField, { InlineStyleControls } from "./FormattedTextField";

const FIELD = "mt-1 text-xs font-semibold leading-5 text-[var(--text-muted)]";
const RANGE = "mt-2 w-full accent-[var(--accent)]";
const SELECT =
  "block w-full min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 py-3 text-base leading-6 text-[var(--text)] focus:border-[var(--accent-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--focus)]";

type Props = {
  block: ArticleBlock;
  index: number;
  total: number;
  onChange: (block: ArticleBlock) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onAddBlock: (type: NewBlockType) => void;
};

const StyleControls = ({ value, onChange }: { value: BlockStyle; onChange: (style: BlockStyle) => void }) => {
  return (
    <>
      <div className={FIELD}>
        Background
        <input type="color" aria-label="Block background color" value={value.backgroundColor || "#FFFFFF"} onChange={(event) => onChange({ ...value, backgroundColor: event.target.value })} />
      </div>
      <div className={FIELD}>
        Text color
        <input type="color" aria-label="Block text color" value={value.color || "#344054"} onChange={(event) => onChange({ ...value, color: event.target.value })} />
      </div>
      <div className={FIELD}>
        Font family
        <select className={SELECT} value={value.fontFamily} onChange={(event) => onChange({ ...value, fontFamily: event.target.value })}>
          <option value="">Theme default</option>
          {["Arial", "Georgia", "Inter", "Times New Roman", "Trebuchet MS", "Verdana"].map((font) => <option key={font} value={font}>{font}</option>)}
        </select>
      </div>
      <div className={FIELD}>
        Font size · {value.fontSize || "Theme"}
        <input className={RANGE} type="range" min="0" max="56" value={value.fontSize} onChange={(event) => onChange({ ...value, fontSize: Number(event.target.value) })} />
      </div>
      <div className={FIELD}>
        Alignment
        <select className={SELECT} value={value.textAlignment} onChange={(event) => onChange({ ...value, textAlignment: event.target.value as BlockStyle["textAlignment"] })}>
          <option value="INHERIT">Theme default</option>
          <option value="LEFT">Left</option>
          <option value="CENTER">Center</option>
          <option value="RIGHT">Right</option>
          <option value="JUSTIFY">Justify</option>
        </select>
      </div>
      <label className={FIELD}>
        Line spacing
        <select className={SELECT} value={value.lineHeight ?? ""} onChange={(event) => onChange({ ...value, lineHeight: event.target.value ? Number(event.target.value) : undefined })}>
          <option value="">Default</option>
          {[1, 1.25, 1.5, 2, 2.5, 3].map((height) => <option key={height} value={height}>{height}</option>)}
        </select>
      </label>
      <label className={FIELD}>
        Indentation
        <select className={SELECT} value={value.indentation ?? 0} onChange={(event) => onChange({ ...value, indentation: Number(event.target.value) })}>
          {[0, 1, 2, 3, 4].map((level) => <option key={level} value={level}>{level === 0 ? "None" : level}</option>)}
        </select>
      </label>
    </>
  );
};

function ImageFields({ block, onChange }: { block: ImageBlock; onChange: (next: ImageBlock) => void }) {
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <div className={cx(FIELD, "sm:col-span-2")}>
        Alternative text (required)
        <Input maxLength={1000} required value={block.altText} onChange={(event) => onChange({ ...block, altText: event.target.value })} placeholder="Describe the image for screen readers" />
      </div>
      <div className={cx(FIELD, "sm:col-span-2")}>
        Caption
        <Input maxLength={500} value={block.caption} onChange={(event) => onChange({ ...block, caption: event.target.value })} placeholder="Optional image caption" />
      </div>
    </div>
  );
}

const EditorBlock = ({
  block,
  index,
  total,
  onChange,
  onMove,
  onRemove,
  onAddBlock,
}: Props) => {
  const [tableExpanded, setTableExpanded] = useState(false);
  const [addType, setAddType] = useState<NewBlockType>("paragraph");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const firstCell = block.type === "table" && block.rows[0]?.[0] !== undefined
    ? tableCell(block.rows[0][0]).text.replace(/\s+/g, " ").trim()
    : "";
  const latest = useRef({ block, onChange });
  latest.current = { block, onChange };
  return (
    <Card className="min-w-0" data-editor-block-id={block.id} aria-label={"Article block " + (index + 1)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-[var(--text-soft)]">
          {block.type === "table" ? "Table · " + block.rows.length + "×" + (block.rows[0]?.length ?? 0)
            : block.type === "heading" ? "Heading H" + block.level : block.type === "image" ? "Image / GIF" : block.type}
        </span>
        <div className="flex items-center gap-1">
          {block.type === "table" && <button type="button" className="rounded px-2 py-1 text-xs font-semibold underline"
            title={tableExpanded ? "Collapse table block" : "Expand table block"}
            aria-expanded={tableExpanded} onClick={() => setTableExpanded((expanded) => !expanded)}>
            {tableExpanded ? "Collapse" : "Expand"}
          </button>}
          <Button variant="icon" size="icon" aria-label="Move block up" title="Move block up" disabled={index === 0} onClick={() => onMove(-1)}>
            <EditorIcon name="arrow-up" />
          </Button>
          <Button variant="icon" size="icon" aria-label="Move block down" title="Move block down" disabled={index === total - 1} onClick={() => onMove(1)}>
            <EditorIcon name="arrow-down" />
          </Button>
          <Button variant="icon" size="icon" aria-label="Remove block" title="Remove block" onClick={onRemove}>
            <EditorIcon name="trash" />
          </Button>
        </div>
      </div>

      {(block.type === "heading" || block.type === "paragraph" || block.type === "quote") && (
        <FormattedTextField label={block.type === "heading" ? "Heading text" : block.type === "quote" ? "Quoted text" : "Paragraph text"}
          maxLength={block.type === "heading" ? 500 : block.type === "quote" ? 3000 : 5000}
          inputRef={textRef} value={block.text} onChange={(text) => onChange({ ...block, text })}/>
      )}

      {block.type === "list" && (
        <div className={FIELD}>
          <label><input type="checkbox" checked={block.ordered === true} onChange={(event) => onChange({ ...block, ordered: event.target.checked })}/> Numbered list</label>
          <FormattedTextField label="List items" inputRef={textRef} maxLength={100099} value={block.items.join("\n")}
            onChange={(text) => onChange({ ...block, items: text.split("\n") })}/>
        </div>
      )}

      {block.type === "image" && (
        <div className="grid gap-3">
          <BlockMediaField label="Article image" accept="image/jpeg,image/png,image/webp,image/gif" name={block.media.name} url={block.media.url}
            upload={uploadOriginalImage} onUploaded={(media) => {
              const current = latest.current.block;
              if (current.type === "image") latest.current.onChange(applyImageUpload(current, media));
            }} onRemove={onRemove}/>
        </div>
      )}

      {block.type === "table" && !tableExpanded && <button type="button" className="mb-2 block max-w-full truncate text-left text-xs text-[var(--text-muted)]"
        title="Expand table block"
        onClick={() => setTableExpanded(true)}>{firstCell || "Empty table"} · Expand</button>}
      {block.type === "table" && <div hidden={!tableExpanded}>
        <ExtendedBlockFields block={block} onChange={onChange}/>
      </div>}
      {!("style" in block) && block.type !== "image" && block.type !== "table" && <ExtendedBlockFields block={block} onChange={onChange}/>}
      {("style" in block || ["image", "table", "html", "gallery"].includes(block.type)) && (
        <details className="mt-3 border-t border-[var(--border)] pt-3">
          <summary className="cursor-pointer text-xs font-semibold text-[var(--text-muted)]">Styling options</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(block.type === "heading" || block.type === "paragraph" || block.type === "quote" || block.type === "list") &&
              <InlineStyleControls inputRef={textRef} list={block.type === "list"} value={block.type === "list" ? block.items.join("\n") : block.text}
                maxLength={block.type === "heading" ? 500 : block.type === "quote" ? 3000 : block.type === "list" ? 100099 : 5000}
                onChange={(text) => block.type === "list" ? onChange({ ...block, items: text.split("\n") }) : onChange({ ...block, text })}/>}
            {(block.type === "heading" || block.type === "paragraph") && <label className={FIELD}>Paragraph style
              <select className={SELECT} value={block.type === "heading" ? String(block.level) : "paragraph"} onChange={(event) => {
                const level = event.target.value;
                if (level === "paragraph") onChange({ id: block.id, type: "paragraph", text: block.text, style: block.style });
                else onChange({ id: block.id, type: "heading", level: Number(level) as 2 | 3 | 4, text: block.text, style: block.style });
              }}>
                <option value="paragraph">Paragraph</option><option value="2">Heading H2</option><option value="3">Heading H3</option><option value="4">Heading H4</option>
              </select>
            </label>}
            {"style" in block && block.type !== "divider" && <StyleControls value={block.style} onChange={(style) => onChange({ ...block, style })}/>}
            {block.type === "divider" && <>
              <label className={FIELD}>Style<select className={SELECT} value={block.lineStyle ?? "SINGLE"} onChange={(e) => onChange({ ...block, lineStyle: e.target.value as "SINGLE" | "DOUBLE" | "DASHED" | "DOTTED" })}>{["SINGLE", "DOUBLE", "DASHED", "DOTTED"].map((v) => <option key={v}>{v}</option>)}</select></label>
              <label className={FIELD}>Width<select className={SELECT} value={block.width ?? "LARGE"} onChange={(e) => onChange({ ...block, width: e.target.value as "LARGE" | "MEDIUM" | "SMALL" })}>{["LARGE", "MEDIUM", "SMALL"].map((v) => <option key={v}>{v}</option>)}</select></label>
              <label className={FIELD}>Alignment<select className={SELECT} value={block.alignment ?? "CENTER"} onChange={(e) => onChange({ ...block, alignment: e.target.value as "LEFT" | "CENTER" | "RIGHT" })}>{["LEFT", "CENTER", "RIGHT"].map((v) => <option key={v}>{v}</option>)}</select></label>
            </>}
            {block.type === "image" && <>
              <ImageFields block={block} onChange={onChange}/>
              <label className={FIELD}>Image link<input type="url" className={SELECT} value={block.link ?? ""} onChange={(event) => onChange({ ...block, link: event.target.value })} placeholder="https://example.com"/></label>
              <label className={FIELD}>Image width<select className={SELECT} value={block.width} onChange={(event) => onChange({ ...block, width: event.target.value as ImageBlock["width"] })}>
                {([["SMALL", "Small fit"], ["CONTENT", "Medium"], ["ORIGINAL", "Original"], ["FULL_WIDTH", "Full width"]] as const).map(([width, label]) => <option key={width} value={width}>{label}</option>)}
              </select></label>
              <label className={FIELD}>Alignment<select className={SELECT} value={block.alignment} onChange={(event) => onChange({ ...block, alignment: event.target.value as ImageBlock["alignment"] })}>
                {["LEFT", "CENTER", "RIGHT"].map((alignment) => <option key={alignment}>{alignment}</option>)}
              </select></label>
              <label className={FIELD}><input type="checkbox" checked={block.textWrap} onChange={(event) => onChange({ ...block, textWrap: event.target.checked })}/> Wrap text around image</label>
            </>}
            {(block.type === "table" || block.type === "html" || block.type === "gallery") && <ExtendedStyleControls block={block} onChange={onChange}/>}
          </div>
        </details>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
        <select
          aria-label="Block type to add below"
          className="min-h-9 min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-raised)] px-2 text-sm text-[var(--text)] sm:flex-none"
          value={addType}
          onChange={(event) => setAddType(event.target.value as NewBlockType)}
        >
          <option value="paragraph">Paragraph</option>
          <option value="heading">Heading</option>
          <option value="list">Bullet list</option>
          <option value="quote">Quote</option>
          <option value="divider">Divider</option>
          <option value="image">Image / GIF</option>
          <option value="ordered">Numbered list</option>
          <option value="spacer">Paragraph spacer</option>
          <option value="button">Button</option>
          <option value="faq">Expandable FAQ</option>
          <option value="video">Video</option>
          <option value="audio">Audio</option>
          <option value="gallery">Gallery</option>
          <option value="table">Table</option>
          <option value="html">HTML embed</option>
        </select>

        <button
          type="button"
          onClick={() => {
            onAddBlock(addType);
            setAddType("paragraph");
          }}
          className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg bg-[var(--accent)] px-3 text-sm font-semibold text-[var(--accent-text)]"
        >
          <EditorIcon name="plus" size={16} />
          <span>Add block below</span>
        </button>
      </div>
    </Card>
  );
};

export default EditorBlock;
