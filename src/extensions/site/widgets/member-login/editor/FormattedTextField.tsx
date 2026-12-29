import { useRef } from "react";
import { Textarea } from "../components/ui";

const FormattedTextField = ({ label, value, onChange, maxLength }: {
  label: string; value: string; onChange: (value: string) => void; maxLength: number;
}) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const wrap = (before: string, after: string) => {
    const input = ref.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const next = value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end);
    if (next.length > maxLength || start === end) return;
    onChange(next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(start + before.length, end + before.length);
    });
  };
  return <div className="grid gap-2">
    <div className="flex flex-wrap gap-2" aria-label="Text formatting">
      {[["Bold", "**", "**"], ["Italic", "*", "*"], ["Underline", "<u>", "</u>"], ["Strikethrough", "~~", "~~"]].map(([name, before, after]) =>
        <button key={name} type="button" title={"Apply " + name!.toLowerCase() + " to selection"} className="rounded border border-[var(--border)] px-2 py-1 text-xs" onClick={() => wrap(before!, after!)}>{name}</button>
      )}
    </div>
    <label className="grid gap-1">{label}<Textarea ref={ref} rows={4} maxLength={maxLength} value={value} onChange={(event) => onChange(event.target.value)}/></label>
    <span className="text-xs text-[var(--text-soft)]">Select text to apply formatting.</span>
  </div>;
};

export default FormattedTextField;
