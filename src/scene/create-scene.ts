import type { MemoryView, ValueView, VariableView } from "@/cpp/memory-view";
import { FIGURE_GAP, measureText, PADDING, SceneBuilder, type FigureContext, type Pointer } from "./builder";
import { describeValue, readWholeNumber } from "./describe-value";
import { addGraph } from "./graph";
import { addGrid, isGrid } from "./grid";
import { RANGE_NAMES, type Hint, type Hints, type ReadNumber } from "./hints";
import { addNodes, type StructView } from "./nodes";
import { addThread, type SequenceView } from "./thread";
import { addForest, addHeap } from "./tree-of-positions";
import type { Scene, Tone } from "./types";

const TONES: Tone[] = ["gold", "turquoise", "coral"];
const VALUE_HEIGHT = 34;

type SceneInput = {
  memory: MemoryView;
  looked?: number[];
  hints?: Hints;
  /** How much room there is. A scene can still get wider than this. */
  width: number;
};

/** Turns the memory of a program into beads and threads with their places. */
export function createScene({ memory, looked = [], hints = {}, width }: SceneInput): Scene {
  const builder = new SceneBuilder(width);
  const frame = memory.frames[memory.frames.length - 1];
  const variables = collectVariables(memory);
  const own = new Map(frame.variables.map((variable) => [variable.name, variable]));

  const findView = (name: string) => (own.get(name) ?? variables.find((variable) => variable.name === name))?.value;
  const read: ReadNumber = (name) => readWholeNumber(own.get(name)?.value);
  const lookedBeads = new Set(looked);

  // Inside a function only its own values matter. The threads outside stay in view.
  const values = frame.variables.filter(({ value }) => isPlainValue(value));
  addValues(builder, values);

  const threads = variables.filter(
    (variable): variable is VariableView & { value: SequenceView } =>
      variable.value.kind === "sequence" && hints[variable.name]?.drawing !== "hidden",
  );
  const rangeOwner = findRangeOwner(memory, threads, own);
  threads.forEach(({ name, value: view }, position) => {
    const hint = hints[name] ?? {};
    const context: FigureContext = {
      builder,
      hint: hint.active || view.address !== rangeOwner ? hint : { ...hint, active: createRange(own) },
      read,
      findView,
      looked: lookedBeads,
      tone: TONES[position % TONES.length],
    };
    addFigure(context, name, view, hint, findPointers(memory, own, view, view.address === rangeOwner));
  });

  addNodes(
    { builder, hint: {}, read, findView, looked: lookedBeads, tone: "turquoise" },
    memory,
    findNodePointers(variables),
  );
  return builder.build(memory.frames.slice(1).map(({ name }) => name));
}

function addFigure(context: FigureContext, name: string, view: SequenceView, hint: Hint, pointers: Pointer[]): void {
  switch (hint.drawing) {
    case "graph":
      return addGraph(context, { name, view });
    case "forest":
      return addForest(context, { name, view });
    case "heap":
      return addHeap(context, { name, view });
    default:
      if (view.container === "priority_queue") return addHeap(context, { name, view });
      if (isGrid(view)) return addGrid(context, { name, view });
      return addThread(context, { name, view }, pointers);
  }
}

/**
 * The variables of the function that is running, and the ones that always exist.
 * A reference and what it refers to are the same thing, so only the inner name is shown.
 */
function collectVariables({ frames }: MemoryView): VariableView[] {
  const current = frames[frames.length - 1];
  const outside = frames.length > 1 ? frames[0].variables : [];
  // A full program has its variables in `main`, one step further in.
  const main = frames.length > 2 && frames[1].name === "main" ? frames[1].variables : [];
  const own = new Set(current.variables.map(({ name }) => name));
  const ownAddresses = new Set(current.variables.map(({ value }) => value.address));
  // The same name can exist outside as well, but the code that is running can't see that one.
  const visible = [...outside, ...main].filter(
    ({ name, value }) => ownAddresses.has(value.address) || !own.has(name),
  );
  const shown = new Map<number, VariableView>();
  for (const variable of [...visible, ...current.variables]) {
    // Setting an existing key keeps its position, so threads don't jump when a call starts.
    if (variable.value.kind !== "function") shown.set(variable.value.address, variable);
  }
  // A reference to one row of a grid is already visible as a part of that grid.
  const inner = new Set([...shown.values()].flatMap(({ value }) => listInnerAddresses(value)));
  return [...shown.values()].filter(({ value }) => value.kind !== "sequence" || !inner.has(value.address));
}

function listInnerAddresses(view: ValueView): number[] {
  if (view.kind !== "sequence" || view.container === "string") return [];
  return view.items.flatMap((item) => [item.address, ...listInnerAddresses(item)]);
}

const isPlainValue = (view: ValueView) =>
  view.kind === "value" ||
  view.kind === "nothing" ||
  (view.kind === "place" && (view.state === "null" || view.state === "gone")) ||
  (view.kind === "struct" && !isNode(view));

const isNode = (view: StructView) => view.fields.some(({ value }) => value.kind === "place" && value.isPointer);

/** Single values, side by side. */
function addValues(builder: SceneBuilder, variables: VariableView[]): void {
  if (variables.length === 0) return;
  let x = PADDING;
  for (const { name, value } of variables) {
    const text = describeValue(value);
    const width = measureText(name) + measureText(text) + 34;
    if (x + width > builder.width - PADDING && x > PADDING) {
      x = PADDING;
      builder.top += VALUE_HEIGHT;
    }
    builder.labels.push({ key: `value-${value.address}`, text: name, value: text, x, y: builder.top, kind: "value" });
    x += width + 8;
  }
  builder.top += VALUE_HEIGHT + FIGURE_GAP / 2;
}

function findRangeNames(own: Map<string, VariableView>) {
  return RANGE_NAMES.find((names) => names.every((name) => readWholeNumber(own.get(name)?.value) !== null));
}

/** Names like `left` and `right` say which part of a thread still matters. */
function findRangeOwner(
  { indexNames }: MemoryView,
  threads: { value: SequenceView }[],
  own: Map<string, VariableView>,
): number | null {
  if (!findRangeNames(own)) return null;
  const candidates = threads.filter(({ value }) => !isGrid(value));
  const used = candidates.find(({ value }) => indexNames.get(value.address)?.some((name) => own.has(name)));
  return (used ?? candidates[0])?.value.address ?? null;
}

const createRange =
  (own: Map<string, VariableView>): Hint["active"] =>
  (read, length) => {
    const names = findRangeNames(own);
    if (!names) return null;
    const [first, last] = names.map((name) => read(name)!);
    // Positions outside of the thread mean that these are other numbers.
    return first >= 0 && first <= length && last >= -1 && last <= length ? [first, last] : null;
  };

function findPointers(
  { indexNames }: MemoryView,
  own: Map<string, VariableView>,
  view: SequenceView,
  ownsRange: boolean,
): Pointer[] {
  const pointers: Pointer[] = [];
  const names = new Set([...(ownsRange ? (findRangeNames(own) ?? []) : []), ...(indexNames.get(view.address) ?? [])]);
  for (const name of names) {
    const position = readWholeNumber(own.get(name)?.value);
    if (position !== null && position >= -1 && position <= view.items.length) pointers.push({ name, position });
  }
  for (const { name, value } of own.values()) {
    if (value.kind === "place" && value.container === view.address && value.position !== null) {
      pointers.push({ name, position: value.position });
    }
  }
  return pointers;
}

function findNodePointers(variables: VariableView[]): { name: string; target: number }[] {
  return variables.flatMap(({ name, value }) =>
    value.kind === "place" && value.isPointer && value.target !== null ? [{ name, target: value.target }] : [],
  );
}
