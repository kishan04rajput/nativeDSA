import type { MemoryView, ValueView } from "@/cpp/memory-view";
import { runCode, viewProgram } from "@/cpp/run-code";
import type { Program } from "@/cpp/values";
import { describeValue } from "@/scene/describe-value";

export type CodePreview = { kind: "change" | "problem"; text: string };

const MOST_CHANGES = 3;

/** Says what the typed code would do, without doing it. */
export function previewCode(program: Program, code: string): CodePreview | null {
  if (code.trim() === "") return null;
  const { program: nextProgram, output, error } = runCode(program, code);
  if (error?.isUnfinished) return null;
  if (error) {
    const place = code.includes("\n") ? `Line ${error.line}: ` : "";
    return { kind: "problem", text: `${place}${error.message}` };
  }
  const changes = describeChanges(viewProgram(program), viewProgram(nextProgram));
  for (const [name, definitions] of nextProgram.functions) {
    if (program.functions.get(name) !== definitions && !hasSameSources(program, nextProgram, name)) {
      changes.push(`the function \`${name}\` is ready to be called`);
    }
  }
  for (const name of nextProgram.structs.keys()) {
    if (!program.structs.has(name)) changes.push(`\`${name}\` becomes a type`);
  }
  if (output) changes.push(`prints \`${shorten(output.trim().replaceAll("\n", " "))}\``);
  if (changes.length === 0) return { kind: "change", text: "Nothing in memory changes." };
  const shown = changes.slice(0, MOST_CHANGES);
  const rest = changes.length - shown.length;
  const text = `${shown.join(", ")}${rest > 0 ? `, and ${rest} more` : ""}.`;
  return { kind: "change", text: text[0].toUpperCase() + text.slice(1) };
}

const hasSameSources = (before: Program, after: Program, name: string) => {
  const list = (program: Program) => program.functions.get(name)?.map(({ source, line }) => `${source}:${line}`).join();
  return list(before) === list(after);
};

const shorten = (text: string) => (text.length > 40 ? `${text.slice(0, 39)}…` : text);

function describeChanges(before: MemoryView, after: MemoryView): string[] {
  const oldValues = new Map(before.frames[0].variables.map(({ name, value }) => [name, value]));
  const changes = after.frames[0].variables.flatMap(({ name, value }) => {
    const old = oldValues.get(name);
    const text = describe(value);
    if (!old) return [`\`${name}\` appears with \`${shorten(text)}\``];
    return describe(old) === text ? [] : [`\`${name}\` becomes \`${shorten(text)}\``];
  });
  const newObjects = after.heap.length - before.heap.length;
  if (newObjects > 0) changes.push(newObjects === 1 ? "a new object appears" : `${newObjects} new objects appear`);
  if (newObjects < 0) changes.push(newObjects === -1 ? "an object is deleted" : `${-newObjects} objects are deleted`);
  return changes;
}

/** Pointers show where they point, because `→` alone looks the same before and after. */
function describe(view: ValueView): string {
  if (view.kind === "place" && view.state === "valid") {
    return view.position !== null ? `position ${view.position}` : `object ${view.target}`;
  }
  return describeValue(view);
}
