import { useRef } from "react";
import { applyVideoUpload, applyThumbnailUpload, applyGalleryUpload, tableCell, type ExtendedBlock, type ExtendedType, type TableCell } from "../../../../../lib/ricos-extended";
import { Input, Textarea } from "../components/ui";
import { uploadOriginalImage } from "../lib/article-media-upload";
import { uploadBlockRecording } from "../lib/block-media-upload";
import BlockMediaField from "./BlockMediaField";

export const newExtendedBlock = (type: ExtendedType, id: string): ExtendedBlock => {
  switch (type) {
    case "spacer": return { type, id };
    case "button": return { type, id, text: "Shop now", url: "https://example.com", target: "BLANK", alignment: "CENTER", textWrap: false };
    case "faq": return { type, id, items: [{ question: "Question", answer: "Answer" }], expandOnlyOne: false, initialExpandedItems: "NONE", direction: "LTR" };
    case "video": return { type, id, mediaId: "", duration: 0, thumbnailId: "", width: 1280, height: 720, autoPlay: false };
    case "audio": return { type, id, mediaId: "", name: "", authorName: "", disableDownload: false };
    case "gallery": return { type, id, items: [{ mediaId: "", width: 1200, height: 800, altText: "" }], columns: 3 };
    case "table": return { type, id, rows: [["Column 1", "Column 2"], ["", ""]] };
    case "html": return { type, id, source: "HTML", content: "<p>Enter your embed content here.</p>", width: 600, height: 300 };
  }
};

const imageAccept = "image/jpeg,image/png,image/webp,image/gif";
const StyleColor = ({ label, value, onChange }: { label: string; value?: string; onChange: (value?: string) => void }) =>
  <div className="flex flex-wrap items-center gap-2 text-xs">
    <label className="flex items-center gap-2">{label}
      <input type="color" value={value || "#FFFFFF"} onChange={(event) => onChange(event.target.value)}/>
    </label>
    <button type="button" title={"Reset " + label.toLowerCase()} aria-label={"Reset " + label.toLowerCase()} onClick={() => onChange(undefined)}>Clear</button>
  </div>;

export const ExtendedStyleControls = ({ block, onChange }: {
  block: Extract<ExtendedBlock, { type: "table" | "html" | "gallery" }>; onChange: (block: ExtendedBlock) => void;
}) => {
  if (block.type === "html") return <>
    <label className="grid gap-1 text-xs">Width (px)<Input type="number" min={1} max={20000} value={block.width} onChange={(event) => onChange({ ...block, width: Number(event.target.value) })}/></label>
    <label className="grid gap-1 text-xs">Height (px)<Input type="number" min={1} max={20000} value={block.height} onChange={(event) => onChange({ ...block, height: Number(event.target.value) })}/></label>
  </>;
  if (block.type === "gallery") return <>
    <label className="grid gap-1 text-xs">Gallery layout
      <select value={block.layout ?? "GRID"} onChange={(event) => onChange({ ...block, layout: event.target.value as "GRID" | "MASONRY" | "SLIDER" })}>
        <option value="GRID">Grid</option><option value="MASONRY">Masonry</option><option value="SLIDER">Slider</option>
      </select>
    </label>
    {(block.layout ?? "GRID") !== "SLIDER" && <label className="grid gap-1 text-xs">Columns
    <Input type="number" min={1} max={6} value={block.columns} onChange={(event) => onChange({ ...block, columns: Math.max(1, Math.min(6, Number(event.target.value))) })}/>
    </label>}
  </>;
  const updateCell = (rowIndex: number, colIndex: number, next: TableCell) => onChange({ ...block,
    rows: block.rows.map((row, r) => r === rowIndex ? row.map((cell, c) => c === colIndex ? next : cell) : row) });
  return <>
    <StyleColor label="Cell background" value={block.backgroundColor} onChange={(backgroundColor) => onChange({ ...block, backgroundColor })}/>
    <StyleColor label="Table border" value={block.borderColor} onChange={(borderColor) => onChange({ ...block, borderColor })}/>
    <label className="grid gap-1 text-xs">Border width (px)<Input type="number" min={0} max={20} value={block.borderWidth ?? 1}
      onChange={(event) => onChange({ ...block, borderWidth: Math.max(0, Math.min(20, Number(event.target.value))) })}/></label>
    {block.rows.map((row, r) => row.map((raw, c) => {
      const cell = tableCell(raw);
      return <details key={r + "-" + c} className="rounded border border-[var(--border)] p-2">
        <summary className="cursor-pointer text-xs">Cell {r + 1}, {c + 1} styling</summary>
        <div className="mt-2 grid gap-2">
          <label className="text-xs">Alignment <select value={cell.alignment ?? "LEFT"} onChange={(event) => updateCell(r, c, { ...cell, alignment: event.target.value as TableCell["alignment"] })}>
            {["LEFT", "CENTER", "RIGHT", "JUSTIFY"].map((value) => <option key={value}>{value}</option>)}
          </select></label>
          <StyleColor label="Cell background" value={cell.backgroundColor} onChange={(backgroundColor) => updateCell(r, c, { ...cell, backgroundColor })}/>
          <StyleColor label="Cell border" value={cell.borderColor} onChange={(borderColor) => updateCell(r, c, { ...cell, borderColor })}/>
          <label className="grid gap-1 text-xs">Border width (px)<Input type="number" min={0} max={20} value={cell.borderWidth ?? block.borderWidth ?? 1}
            onChange={(event) => updateCell(r, c, { ...cell, borderWidth: Math.max(0, Math.min(20, Number(event.target.value))) })}/></label>
        </div>
      </details>;
    }))}
  </>;
};

const ExtendedBlockFields = ({ block, onChange }: { block: ExtendedBlock; onChange: (block: ExtendedBlock) => void }) => {
  const latest = useRef({ block, onChange });
  latest.current = { block, onChange };
  const field = (label: string, value: string | number, change: (value: string) => void, numeric = false) => (
    <label className="grid gap-1 text-xs font-semibold">{label}
      <Input type={numeric ? "number" : "text"} min={numeric ? 1 : undefined} value={value} onChange={(event) => change(event.target.value)}/>
    </label>
  );
  const check = (label: string, value: boolean, change: (value: boolean) => void) => (
    <label className="flex gap-2 text-xs font-semibold"><input type="checkbox" checked={value} onChange={(event) => change(event.target.checked)}/>{label}</label>
  );
  if (block.type === "spacer") return <p className="text-xs">Empty paragraph spacer</p>;
  if (block.type === "button") return <div className="grid gap-3 sm:grid-cols-2">
    {field("Button text", block.text, (text) => onChange({ ...block, text }))}
    {field("Link URL", block.url, (url) => onChange({ ...block, url }))}
    <label className="text-xs">Open link <select value={block.target} onChange={(e) => onChange({ ...block, target: e.target.value as "SELF" | "BLANK" })}><option value="SELF">Same tab</option><option value="BLANK">New tab</option></select></label>
    <label className="text-xs">Alignment <select value={block.alignment ?? "CENTER"} onChange={(event) => onChange({ ...block, alignment: event.target.value as "LEFT" | "CENTER" | "RIGHT" })}>
      {["LEFT", "CENTER", "RIGHT"].map((alignment) => <option key={alignment}>{alignment}</option>)}
    </select></label>
    {check("Wrap text around button", block.textWrap ?? false, (textWrap) => onChange({ ...block, textWrap }))}
  </div>;
  if (block.type === "faq") return <div className="grid gap-3">
    {block.items.map((item, index) => <div key={index} className="grid gap-2">
      {field("Question", item.question, (question) => onChange({ ...block, items: block.items.map((v, i) => i === index ? { ...v, question } : v) }))}
      <label className="text-xs">Answer<Textarea value={item.answer} onChange={(e) => onChange({ ...block, items: block.items.map((v, i) => i === index ? { ...v, answer: e.target.value } : v) })}/></label>
      <button type="button" title="Remove this FAQ item" disabled={block.items.length <= 1} onClick={() => onChange({ ...block, items: block.items.filter((_, i) => i !== index) })}>Remove question</button>
    </div>)}
    <button type="button" title="Add an FAQ item" disabled={block.items.length >= 30} onClick={() => onChange({ ...block, items: [...block.items, { question: "", answer: "" }] })}>Add question</button>
    {check("Expand only one item", block.expandOnlyOne, (expandOnlyOne) => onChange({ ...block, expandOnlyOne }))}
    <label className="text-xs">Initially expanded <select value={block.initialExpandedItems ?? "NONE"} onChange={(e) => onChange({ ...block, initialExpandedItems: e.target.value as "NONE" | "FIRST" | "ALL" })}>
      <option value="NONE">None</option><option value="FIRST">First</option><option value="ALL">All</option>
    </select></label>
    <label className="text-xs">Direction <select value={block.direction ?? "LTR"} onChange={(e) => onChange({ ...block, direction: e.target.value as "LTR" | "RTL" })}>
      <option value="LTR">Left to right</option><option value="RTL">Right to left</option>
    </select></label>
    {check("FAQ page metadata", block.isQapageData ?? false, (isQapageData) => onChange({ ...block, isQapageData }))}
  </div>;
  if (block.type === "video") return <div className="grid gap-3">
    <BlockMediaField label="Video" kind="video" accept="video/*,.mov,.mkv" name={block.name || (block.mediaId ? "Uploaded video" : undefined)} url={block.url}
      upload={(file, progress) => uploadBlockRecording(file, "video", progress)} onUploaded={(media) => {
        const current = latest.current.block;
        if (current.type === "video") latest.current.onChange(applyVideoUpload(current, media));
      }} onRemove={() => onChange({ ...block, mediaId: "", url: undefined, name: undefined })}/>
    <BlockMediaField label="Thumbnail (optional)" accept={imageAccept} name={block.thumbnailName || (block.thumbnailId ? "Uploaded thumbnail" : undefined)} url={block.thumbnailUrl}
      upload={uploadOriginalImage} onUploaded={(media) => {
        const current = latest.current.block;
        if (current.type === "video") latest.current.onChange(applyThumbnailUpload(current, media));
      }} onRemove={() => onChange({ ...block, thumbnailId: "", thumbnailUrl: undefined, thumbnailName: undefined })}/>
    {check("Autoplay", block.autoPlay ?? false, (autoPlay) => onChange({ ...block, autoPlay }))}
  </div>;
  if (block.type === "audio") return <div className="grid gap-3">
    <BlockMediaField label="Audio" kind="audio" accept="audio/*,.wav,.flac" name={block.mediaId ? block.name || "Uploaded audio" : undefined} url={block.url}
      upload={(file, progress) => uploadBlockRecording(file, "audio", progress)} onUploaded={(media) => {
        const current = latest.current.block;
        if (current.type === "audio") latest.current.onChange({ ...current, mediaId: media.id, url: media.url, name: media.name });
      }} onRemove={() => onChange({ ...block, mediaId: "", url: undefined })}/>
    {field("Track name", block.name, (name) => onChange({ ...block, name }))}
    {field("Artist", block.authorName, (authorName) => onChange({ ...block, authorName }))}
    {check("Disable download", block.disableDownload, (disableDownload) => onChange({ ...block, disableDownload }))}
  </div>;
  if (block.type === "gallery") return <div className="grid gap-3">
    {block.items.map((item, index) => <div key={index} className="grid gap-2">
      <BlockMediaField label={"Image " + (index + 1)} accept={imageAccept} name={item.name || (item.mediaId ? "Uploaded image" : undefined)} url={item.url}
        upload={uploadOriginalImage} onUploaded={(media) => {
          const current = latest.current.block;
          if (current.type === "gallery") latest.current.onChange(applyGalleryUpload(current, index, media));
        }} onRemove={() => onChange({ ...block, items: block.items.length > 1 ? block.items.filter((_, i) => i !== index) : [{ mediaId: "", width: 1200, height: 800, altText: "" }] })}/>
      {field("Alternative text", item.altText, (altText) => onChange({ ...block, items: block.items.map((v, i) => i === index ? { ...v, altText } : v) }))}
    </div>)}
    <button type="button" title="Add a gallery image slot" disabled={block.items.length >= 30} onClick={() => onChange({ ...block, items: [...block.items, { mediaId: "", width: 1200, height: 800, altText: "" }] })}>Add image</button>
  </div>;
  if (block.type === "table") {
    const updateCell = (rowIndex: number, colIndex: number, next: TableCell) => onChange({ ...block,
      rows: block.rows.map((row, r) => r === rowIndex ? row.map((value, c) => c === colIndex ? next : value) : row) });
    return <div className="grid gap-3">
      {block.rows.map((row, r) => <div key={r} className="grid gap-3 rounded border border-[var(--border)] p-2">
        <strong className="text-xs">Row {r + 1}</strong>
        {row.map((raw, c) => {
          const value = tableCell(raw);
          return <div key={c} className="grid gap-2">
            <label className="grid gap-1 text-xs">Cell {c + 1}<Textarea value={value.text} maxLength={2000} onChange={(e) => updateCell(r, c, { ...value, text: e.target.value })}/></label>
            <BlockMediaField label="Cell image (optional)" accept={imageAccept} name={value.image?.name || (value.image ? "Uploaded image" : undefined)} url={value.image?.url}
              upload={uploadOriginalImage} onUploaded={(media) => {
                const current = latest.current.block;
                if (current.type !== "table") return;
                latest.current.onChange({ ...current, rows: current.rows.map((cells, ri) => ri !== r ? cells : cells.map((rawCell, ci) => ci !== c ? rawCell : {
                  ...tableCell(rawCell), image: { mediaId: media.id, url: media.url, name: media.name, width: media.width, height: media.height, altText: media.name },
                })) });
              }} onRemove={() => updateCell(r, c, { ...value, image: undefined })}/>
            {value.image && field("Cell image alternative text", value.image.altText, (altText) => updateCell(r, c, { ...value, image: { ...value.image!, altText } }))}
          </div>;
        })}
      </div>)}
      <button type="button" title="Add a table row" disabled={block.rows.length >= 30} onClick={() => onChange({ ...block, rows: [...block.rows, block.rows[0]!.map(() => "")] })}>Add row</button>
      <button type="button" title="Add a table column" disabled={(block.rows[0]?.length ?? 0) >= 10} onClick={() => onChange({ ...block, rows: block.rows.map((row) => [...row, ""]) })}>Add column</button>
      <button type="button" title="Remove the last row" disabled={block.rows.length <= 1} onClick={() => onChange({ ...block, rows: block.rows.slice(0, -1) })}>Remove last row</button>
      <button type="button" title="Remove the last column" disabled={(block.rows[0]?.length ?? 0) <= 1} onClick={() => onChange({ ...block, rows: block.rows.map((row) => row.slice(0, -1)) })}>Remove last column</button>
    </div>;
  }
  return <div className="grid gap-3">
    <label className="text-xs">Source <select value={block.source} onChange={(e) => onChange({ ...block, source: e.target.value as "HTML" | "URL" })}><option>HTML</option><option>URL</option></select></label>
    <Textarea aria-label={block.source === "HTML" ? "HTML markup" : "Embed URL"} value={block.content} onChange={(e) => onChange({ ...block, content: e.target.value })}/>
    <p className="m-0 text-xs text-[var(--text-soft)]">Edit inline HTML for a CTA card or use an embed URL. The preview displays it in a sandboxed iframe.</p>
  </div>;
};

export default ExtendedBlockFields;
