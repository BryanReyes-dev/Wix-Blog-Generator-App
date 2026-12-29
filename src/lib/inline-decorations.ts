import { inlinePattern } from "./inline-format.ts";

type Decoration = Record<string, unknown>;
export type InlineRun = { text: string; decorations: Decoration[] };

const tagPattern = /<(b|i|u|s)>|<(color|highlight) value="(#[0-9a-fA-F]{6})">|<a href="([^"<>]+)">/g;

function closingTag(text: string, name: string, start: number): number {
  let depth = 1;
  tagPattern.lastIndex = start;
  const closing = "</" + name + ">";
  let cursor = start;
  while (cursor < text.length) {
    tagPattern.lastIndex = cursor;
    const next = tagPattern.exec(text);
    const end = text.indexOf(closing, cursor);
    if (end < 0) return -1;
    if (!next || end < next.index) {
      if (--depth === 0) return end;
      cursor = end + closing.length;
    } else {
      if ((next[1] ?? next[2] ?? "a") === name) depth++;
      cursor = next.index + next[0].length;
    }
  }
  return -1;
}

export function inlineRuns(text: string, sources: Map<string, string>, inherited: Decoration[] = []): InlineRun[] {
  const runs: InlineRun[] = [];
  const append = (value: string, decorations = inherited) => {
    if (value) runs.push({ text: value, decorations });
  };
  const nested = (value: string, decoration: Decoration) => {
    runs.push(...inlineRuns(value, sources, [...inherited, decoration]));
  };
  const link = (url: string): Decoration | null => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
      return { type: "LINK", linkData: { link: { url: parsed.href, target: "BLANK", rel: { noreferrer: true } } } };
    } catch { return null; }
  };
  let cursor = 0;
  while (cursor < text.length) {
    tagPattern.lastIndex = cursor;
    const tag = tagPattern.exec(text);
    const legacy = inlinePattern();
    legacy.lastIndex = cursor;
    const token = legacy.exec(text);
    if (tag && (!token || tag.index <= token.index)) {
      const name = tag[1] ?? tag[2] ?? "a";
      const close = "</" + name + ">";
      const end = closingTag(text, name, tag.index + tag[0].length);
      if (end !== -1) {
        append(text.slice(cursor, tag.index));
        const value = text.slice(tag.index + tag[0].length, end);
        const decorations: Record<string, Decoration> = {
          b: { type: "BOLD", fontWeightValue: 700 },
          i: { type: "ITALIC", italicData: true },
          u: { type: "UNDERLINE" },
          s: { type: "STRIKETHROUGH", strikethroughData: true },
          color: { type: "COLOR", colorData: { foreground: tag[3] } },
          highlight: { type: "COLOR", colorData: { background: tag[3] } },
        };
        const decoration = name === "a" ? link(tag[4] ?? "") : decorations[name];
        if (decoration) nested(value, decoration);
        else append(value);
        cursor = end + close.length;
        continue;
      }
      append(text.slice(cursor, tag.index + tag[0].length));
      cursor = tag.index + tag[0].length;
      continue;
    }
    if (!token) { append(text.slice(cursor)); break; }
    append(text.slice(cursor, token.index));
    const value = token[0];
    if (/^\[S\d+\]$/.test(value)) {
      const decoration = link(sources.get(value.slice(1, -1)) ?? "");
      append(value, decoration ? [...inherited, decoration] : inherited);
    } else if (value.startsWith("**")) nested(value.slice(2, -2), { type: "BOLD", fontWeightValue: 700 });
    else if (value.startsWith("*")) nested(value.slice(1, -1), { type: "ITALIC", italicData: true });
    else if (value.startsWith("~~")) nested(value.slice(2, -2), { type: "STRIKETHROUGH", strikethroughData: true });
    else if (value.startsWith("<u>")) nested(value.slice(3, -4), { type: "UNDERLINE" });
    else if (value.startsWith("==")) nested(value.slice(2, -2), { type: "COLOR", colorData: { background: "#FFFF00" } });
    else {
      const trailing = /[),.;!?]+$/.exec(value)?.[0] ?? "";
      const url = trailing ? value.slice(0, -trailing.length) : value;
      const decoration = link(url);
      append(url, decoration ? [...inherited, decoration] : inherited);
      append(trailing);
    }
    cursor = token.index + value.length;
  }
  return runs;
}
