import { parseCode } from "@/cpp/parser";

const INDENT = "  ";

/** Code that stops in the middle, like an open bracket, needs another line. */
export function isFinishedCode(code: string): boolean {
  try {
    parseCode(code, 0, { structs: [], aliases: new Map() });
    return true;
  } catch (error) {
    return !(error instanceof Error && "isUnfinished" in error && error.isUnfinished);
  }
}

type Typed = { text: string; caret: number };

/** Finds the single character that was typed. Null for anything else, like pasting. */
function findTypedCharacter(before: string, after: string): { character: string; position: number } | null {
  if (after.length !== before.length + 1) return null;
  let position = 0;
  while (position < before.length && before[position] === after[position]) position += 1;
  return before.slice(position) === after.slice(position + 1) ? { character: after[position], position } : null;
}

/** What Enter was pressed for: running a finished line, or starting a new one. */
export function isRunRequest(before: string, after: string): boolean {
  if (before.includes("\n") || before.trim() === "") return false;
  return after === `${before}\n` && isFinishedCode(before);
}

/** Keeps new lines and closing brackets where they belong. */
export function indentTyped(before: string, after: string): Typed | null {
  const typed = findTypedCharacter(before, after);
  if (!typed) return null;
  const { character, position } = typed;
  const lineStart = before.lastIndexOf("\n", position - 1) + 1;
  const line = before.slice(lineStart, position);
  const rest = before.slice(position);

  if (character === "\n") {
    const spaces = /^ */.exec(line)![0];
    const isOpening = line.trimEnd().endsWith("{");
    const indent = spaces + (isOpening ? INDENT : "");
    const isBetweenBrackets = isOpening && rest.startsWith("}");
    const text = `${before.slice(0, position)}\n${indent}${isBetweenBrackets ? `\n${spaces}` : ""}${rest}`;
    return { text, caret: position + 1 + indent.length };
  }
  if (character === "}" && line !== "" && line.trim() === "") {
    const outer = line.slice(INDENT.length);
    return { text: `${before.slice(0, lineStart)}${outer}}${rest}`, caret: lineStart + outer.length + 1 };
  }
  return null;
}
