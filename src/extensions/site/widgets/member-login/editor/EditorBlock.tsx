import { useRef, useState } from "react";
import { tableCell } from "../../../../../lib/ricos-extended";
import type { ArticleBlock, BlockStyle, ImageBlock } from "../../../../../lib/article-document";
import { applyImageUpload } from "../../../../../lib/article-document";
import { uploadOriginalImage } from "../lib/article-media-upload";
import BlockMediaField from "./BlockMediaField";
import { Button, Card, Input, Textarea } from "../components/ui";
import { cx } from "../lib/styles";
import { EditorIcon } from "./EditorIcon";
import ExtendedBlockFields, { ExtendedStyleControls } from "./ExtendedBlockFields";
import FormattedTextField from "./FormattedTextField";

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

const EditorBlock = ({ block, index, total, onChange, onMove, onRemove }: Props) => {
  const [tableExpanded, setTableExpanded] = useState(false);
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

      {block.type === "heading" ? (
        <div className="grid gap-2 sm:grid-cols-[100px_minmax(0,1fr)]">
          <div className={FIELD}>
            Level
            <select className={SELECT} value={String(block.level)} onChange={(event) => onChange({ ...block, level: Number(event.target.value) as 2 | 3 | 4 })}>
              <option value="2">H2</option>
              <option value="3">H3</option>
              <option value="4">H4</option>
            </select>
          </div>
          <div className={FIELD}>
            Heading text
            <Input maxLength={500} value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} />
          </div>
        </div>
      ) : null}

      {(block.type === "paragraph" || block.type === "quote") && (
        <div className={FIELD}>
          <FormattedTextField label={block.type === "quote" ? "Quoted text" : "Paragraph text"} maxLength={block.type === "quote" ? 3000 : 5000} value={block.text} onChange={(text) => onChange({ ...block, text })}/>
        </div>
      )}

      {block.type === "list" && (
        <div className={FIELD}>
          <label><input type="checkbox" checked={block.ordered === true} onChange={(event) => onChange({ ...block, ordered: event.target.checked })}/> Numbered list</label>
          List items
          <Textarea rows={Math.max(3, Math.min(8, block.items.length + 1))} value={block.items.join("\n")} onChange={(event) => onChange({ ...block, items: event.target.value.split("\n") })} placeholder="One item per line" />
        </div>
      )}

      {block.type === "image" && (
        <div className="grid gap-3">
          <BlockMediaField label="Article image" accept="image/jpeg,image/png,image/webp,image/gif" name={block.media.name} url={block.media.url}
            upload={uploadOriginalImage} onUploaded={(media) => {
              const current = latest.current.block;
              if (current.type === "image") latest.current.onChange(applyImageUpload(current, media));
            }} onRemove={onRemove}/>
          <ImageFields block={block} onChange={onChange} />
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
          <summary className="cursor-pointer text-xs font-semibold text-[var(--text-muted)]">Block styling</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {"style" in block && block.type !== "divider" && <StyleControls value={block.style} onChange={(style) => onChange({ ...block, style })}/>}
            {block.type === "divider" && <>
              <label className={FIELD}>Style<select className={SELECT} value={block.lineStyle ?? "SINGLE"} onChange={(e) => onChange({ ...block, lineStyle: e.target.value as "SINGLE" | "DOUBLE" | "DASHED" | "DOTTED" })}>{["SINGLE", "DOUBLE", "DASHED", "DOTTED"].map((v) => <option key={v}>{v}</option>)}</select></label>
              <label className={FIELD}>Width<select className={SELECT} value={block.width ?? "LARGE"} onChange={(e) => onChange({ ...block, width: e.target.value as "LARGE" | "MEDIUM" | "SMALL" })}>{["LARGE", "MEDIUM", "SMALL"].map((v) => <option key={v}>{v}</option>)}</select></label>
              <label className={FIELD}>Alignment<select className={SELECT} value={block.alignment ?? "CENTER"} onChange={(e) => onChange({ ...block, alignment: e.target.value as "LEFT" | "CENTER" | "RIGHT" })}>{["LEFT", "CENTER", "RIGHT"].map((v) => <option key={v}>{v}</option>)}</select></label>
            </>}
            {block.type === "image" && <>
              <label className={FIELD}>Image width<select className={SELECT} value={block.width} onChange={(event) => onChange({ ...block, width: event.target.value as ImageBlock["width"] })}>
                {["SMALL", "CONTENT", "ORIGINAL", "FULL_WIDTH"].map((width) => <option key={width} value={width}>{width.toLowerCase().replace("_", " ")}</option>)}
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
    </Card>
  );
};

export default EditorBlock;
