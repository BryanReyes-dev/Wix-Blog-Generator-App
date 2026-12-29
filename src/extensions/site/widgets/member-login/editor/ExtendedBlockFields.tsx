import type { ExtendedBlock, ExtendedType } from "../../../../../lib/ricos-extended";
import { Input, Textarea } from "../components/ui";

export function newExtendedBlock(type: ExtendedType, id: string): ExtendedBlock {
  switch (type) {
    case "spacer": return { type, id };
    case "button": return { type, id, text: "Shop now", url: "https://example.com", target: "BLANK" };
    case "faq": return { type, id, items: [{ question: "Question", answer: "Answer" }], expandOnlyOne: false };
    case "video": return { type, id, mediaId: "", duration: 0, thumbnailId: "", width: 1280, height: 720 };
    case "audio": return { type, id, mediaId: "", name: "", authorName: "", disableDownload: false };
    case "gallery": return { type, id, items: [{ mediaId: "", width: 1200, height: 800, altText: "" }], columns: 3 };
    case "table": return { type, id, rows: [["Column 1", "Column 2"], ["", ""]] };
    case "html": return { type, id, source: "HTML", content: "", width: 600, height: 300 };
  }
}

export default function ExtendedBlockFields({ block, onChange }: { block: ExtendedBlock; onChange: (block: ExtendedBlock) => void }) {
  const field = (label: string, value: string | number, change: (value: string) => void, numeric = false) => (
    <label className="grid gap-1 text-xs font-semibold text-[var(--text-muted)]">{label}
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
  </div>;
  if (block.type === "faq") return <div className="grid gap-3">
    {block.items.map((item, index) => <div key={index} className="grid gap-2">
      {field("Question", item.question, (question) => onChange({ ...block, items: block.items.map((v, i) => i === index ? { ...v, question } : v) }))}
      <label className="text-xs">Answer<Textarea value={item.answer} onChange={(e) => onChange({ ...block, items: block.items.map((v, i) => i === index ? { ...v, answer: e.target.value } : v) })}/></label>
      <button type="button" disabled={block.items.length <= 1} onClick={() => onChange({ ...block, items: block.items.filter((_, i) => i !== index) })}>Remove question</button>
    </div>)}
    <button type="button" disabled={block.items.length >= 30} onClick={() => onChange({ ...block, items: [...block.items, { question: "", answer: "" }] })}>Add question</button>
    {check("Expand only one item", block.expandOnlyOne, (expandOnlyOne) => onChange({ ...block, expandOnlyOne }))}
  </div>;
  if (block.type === "video") return <div className="grid gap-3 sm:grid-cols-2">
    {field("Wix video media ID", block.mediaId, (mediaId) => onChange({ ...block, mediaId }))}
    {field("Duration (seconds)", block.duration, (v) => onChange({ ...block, duration: Math.max(0, Number(v)) }), true)}
    {field("Thumbnail media ID (optional)", block.thumbnailId, (thumbnailId) => onChange({ ...block, thumbnailId }))}
    {field("Thumbnail width", block.width, (v) => onChange({ ...block, width: Number(v) }), true)}
    {field("Thumbnail height", block.height, (v) => onChange({ ...block, height: Number(v) }), true)}
  </div>;
  if (block.type === "audio") return <div className="grid gap-3 sm:grid-cols-2">
    {field("Wix audio media ID", block.mediaId, (mediaId) => onChange({ ...block, mediaId }))}
    {field("Track name", block.name, (name) => onChange({ ...block, name }))}
    {field("Artist", block.authorName, (authorName) => onChange({ ...block, authorName }))}
    {check("Disable download", block.disableDownload, (disableDownload) => onChange({ ...block, disableDownload }))}
  </div>;
  if (block.type === "gallery") return <div className="grid gap-3">
    {block.items.map((item, index) => <div key={index} className="grid gap-2 sm:grid-cols-2">
      {(["mediaId", "width", "height", "altText"] as const).map((key) => field(key, item[key], (v) => onChange({ ...block, items: block.items.map((x, i) => i === index ? { ...x, [key]: key === "width" || key === "height" ? Number(v) : v } : x) }), key === "width" || key === "height"))}
      <button type="button" disabled={block.items.length <= 1} onClick={() => onChange({ ...block, items: block.items.filter((_, i) => i !== index) })}>Remove image</button>
    </div>)}
    {field("Columns", block.columns, (v) => onChange({ ...block, columns: Number(v) }), true)}
    <button type="button" disabled={block.items.length >= 30} onClick={() => onChange({ ...block, items: [...block.items, { mediaId: "", width: 1200, height: 800, altText: "" }] })}>Add image</button>
  </div>;
  if (block.type === "table") return <div className="grid gap-2">
    <label className="text-xs">Table rows, comma-separated cells
      <Textarea value={block.rows.map((row) => row.join(",")).join("\n")} onChange={(e) => onChange({ ...block, rows: e.target.value.split("\n").map((row) => row.split(",")) })}/>
    </label>
  </div>;
  return <div className="grid gap-3">
    <label className="text-xs">Source <select value={block.source} onChange={(e) => onChange({ ...block, source: e.target.value as "HTML" | "URL" })}><option>HTML</option><option>URL</option></select></label>
    <Textarea aria-label="HTML or URL" value={block.content} onChange={(e) => onChange({ ...block, content: e.target.value })}/>
    {field("Width", block.width, (v) => onChange({ ...block, width: Number(v) }), true)}
    {field("Height", block.height, (v) => onChange({ ...block, height: Number(v) }), true)}
  </div>;
}
