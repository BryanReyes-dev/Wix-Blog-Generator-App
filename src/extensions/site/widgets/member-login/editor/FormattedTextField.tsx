import { useState, type RefObject } from "react";
import { Textarea } from "../components/ui";

type FieldRef = RefObject<HTMLTextAreaElement>;

export default function FormattedTextField({ label, value, onChange, maxLength, inputRef }: {
  label: string; value: string; onChange: (value: string) => void; maxLength: number; inputRef: FieldRef;
}) {
  return <label className="grid gap-1 text-xs font-semibold text-[var(--text-muted)]">
    {label}
    <Textarea ref={inputRef} rows={4} maxLength={maxLength} value={value} onChange={(event) => onChange(event.target.value)}/>
  </label>;
}

export function InlineStyleControls({ inputRef, value, maxLength, onChange, list = false }: {
  inputRef: FieldRef; value: string; maxLength: number; onChange: (value: string) => void; list?: boolean;
}) {
  const [color, setColor] = useState("#344054");
  const [highlight, setHighlight] = useState("#FFFF00");
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const wrap = (before: string, after: string) => {
    const input = inputRef.current;
    if (!input || input.selectionStart === input.selectionEnd) {
      setMessage("Select text in this block first.");
      return;
    }
    const { selectionStart: start, selectionEnd: end } = input;
    if (list && value.slice(start, end).includes("\n")) {
      setMessage("Select text within one list item.");
      return;
    }
    const next = value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end);
    if (next.length > maxLength || (list && next.split("\n").some((item) => item.length > 1000))) {
      setMessage("This formatting exceeds the block's text limit.");
      return;
    }
    setMessage("");
    onChange(next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + before.length, end + before.length);
    });
  };
  const applyLink = () => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
      wrap('<a href="' + parsed.href.replaceAll('"', "%22") + '">', "</a>");
    } catch { setMessage("Enter a valid HTTP or HTTPS link."); }
  };
  return <div className="grid gap-3 sm:col-span-2">
    <p className="m-0 text-xs text-[var(--text-soft)]">Select text in the block, then apply formatting.</p>
    <div className="flex flex-wrap gap-1">
      {([["Bold", "b"], ["Italic", "i"], ["Underline", "u"], ["Strikethrough", "s"]] as const).map(([label, tag]) =>
        <button key={tag} type="button" className="rounded border border-[var(--border)] px-2 py-1 text-xs"
          onClick={() => wrap("<" + tag + ">", "</" + tag + ">")}>{label}</button>)}
    </div>
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <label className="flex items-center gap-1">Text color <input type="color" value={color} onChange={(e) => setColor(e.target.value)}/></label>
      <button type="button" onClick={() => wrap('<color value="' + color + '">', "</color>")}>Apply</button>
      <label className="flex items-center gap-1">Highlight <input type="color" value={highlight} onChange={(e) => setHighlight(e.target.value)}/></label>
      <button type="button" onClick={() => wrap('<highlight value="' + highlight + '">', "</highlight>")}>Apply</button>
    </div>
    <label className="grid gap-1 text-xs">Link URL
      <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com"/>
    </label>
    <button type="button" className="justify-self-start text-xs" onClick={applyLink}>Apply link to selection</button>
    {message && <p role="status" className="m-0 text-xs">{message}</p>}
  </div>;
}
