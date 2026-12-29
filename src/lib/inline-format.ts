export const inlinePattern = () => /\[(S\d+)\]|https?:\/\/[^\s<>"']+|\*\*[^*\n]+\*\*|\*[^*\n]+\*|<u>[^\n]+?<\/u>|~~[^~\n]+~~|==[^\n]+?==|<(color|highlight) value="(#[0-9a-fA-F]{6})">[^\n]+?<\/\2>/g;

export const coloredToken = (token: string): { kind: "color" | "highlight"; color: string; text: string } | null => {
  const match = /^<(color|highlight) value="(#[0-9a-fA-F]{6})">([\s\S]+)<\/\1>$/.exec(token);
  if (!match) return null;
  return { kind: match[1] as "color" | "highlight", color: match[2]!, text: match[3]! };
};
