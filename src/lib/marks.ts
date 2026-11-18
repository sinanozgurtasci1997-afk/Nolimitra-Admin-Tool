export const MARK_COLORS = ["copper", "pine", "ink", "clay", "moss", "gold", "rose", "sky"] as const;
export type MarkColor = (typeof MARK_COLORS)[number];

export type Mark =
  | { kind: "text"; text: string }
  | { kind: "bold"; text: string }
  | { kind: "color"; color: MarkColor; text: string };

const ITEM = /\{madde\}([\s\S]*?)\{\/\}/g;
const COLOR = `\\{(${MARK_COLORS.join("|")})\\}([\\s\\S]*?)\\{\\/\\}`;

export function extractItems(input: string): { text: string; items: string[] } {
  const items: string[] = [];
  const text = input.replace(ITEM, (_match, body: string) => {
    const title = body.replace(/\s+/g, " ").trim().slice(0, 180);
    if (title) items.push(title);
    return "";
  });
  return { text: text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(), items };
}

export function parseMarks(input: string): Mark[] {
  const pattern = new RegExp(`\\*([^*\\n]+)\\*|${COLOR}`, "g");
  const marks: Mark[] = [];
  let cursor = 0;
  for (const match of input.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > cursor) marks.push({ kind: "text", text: input.slice(cursor, index) });
    if (match[1]) marks.push({ kind: "bold", text: match[1] });
    else if (match[2] && match[3]) marks.push({ kind: "color", color: match[2] as MarkColor, text: match[3] });
    cursor = index + match[0].length;
  }
  if (cursor < input.length) marks.push({ kind: "text", text: input.slice(cursor) });
  return marks;
}

export function wrapSelection(value: string, start: number, end: number, kind: "bold" | "color" | "item", color: MarkColor = "copper"): string {
  const selected = value.slice(start, end) || "metin";
  const wrapped =
    kind === "bold" ? `*${selected}*` : kind === "color" ? `{${color}}${selected}{/}` : `{madde}${selected}{/}`;
  return value.slice(0, start) + wrapped + value.slice(end);
}
