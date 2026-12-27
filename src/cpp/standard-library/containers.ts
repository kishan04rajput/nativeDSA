import { CodeError } from "../code-error";
import { toResult, type Interpreter } from "../interpreter";
import type { Type } from "../syntax";
import {
  areSameTypes,
  BOOL,
  describeType,
  isIndexed,
  isKeyed,
  isUnordered,
  SIZE,
  TEXT,
  VOID,
  type SequenceType,
} from "../types";
import { Place, Sequence, StructValue, type Cell, type Result } from "../values";
import { comesBefore, compareValues, readText, writeText } from "./values";

type MethodContext = {
  interpreter: Interpreter;
  /** The container before the dot. */
  holder: Result;
  sequence: Sequence;
  args: Result[];
  line: number;
};

type Method = (context: MethodContext) => Result;

const NOTHING: Result = { type: VOID, value: undefined };
const NOT_FOUND = 2n ** 64n - 1n;

const toSize = (value: number): Result => ({ type: SIZE, value: BigInt(value) });

const getIteratorType = (sequence: Sequence, isReversed = false): Type => ({
  kind: "iterator",
  container: sequence.type,
  isReversed,
});

const toIterator = (sequence: Sequence, cell: Cell | null | undefined): Result => ({
  type: getIteratorType(sequence),
  value: new Place(cell ?? null, sequence),
});

/** The key of an entry: the value itself in a set, and `first` in a map. */
function getKey(cell: Cell, sequence: Sequence): Result {
  const isMap = sequence.type.kind.endsWith("map");
  const key = isMap ? (cell.value as StructValue).fields.get("first")! : cell;
  return { type: key.type, value: key.value, cell: key };
}

/** The first position whose key doesn't come before this one. Only for sorted containers. */
function findStart(interpreter: Interpreter, sequence: Sequence, key: Result, line: number): number {
  let low = 0;
  let high = sequence.cells.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    const isBefore = comesBefore(
      interpreter, sequence.comparator, getKey(sequence.cells[middle], sequence), key, line,
    );
    if (isBefore) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The position after every key that is equal to this one. */
function findEnd(interpreter: Interpreter, sequence: Sequence, key: Result, line: number): number {
  let position = findStart(interpreter, sequence, key, line);
  while (
    position < sequence.cells.length &&
    !comesBefore(interpreter, sequence.comparator, key, getKey(sequence.cells[position], sequence), line)
  ) {
    position += 1;
  }
  return position;
}

function findByKey(interpreter: Interpreter, sequence: Sequence, key: Result, line: number): number {
  if (isUnordered(sequence.type.kind)) {
    return sequence.cells.findIndex(
      (cell) => compareValues(interpreter, getKey(cell, sequence), key, line, true) === 0,
    );
  }
  const position = findStart(interpreter, sequence, key, line);
  return position < findEnd(interpreter, sequence, key, line) ? position : -1;
}

function getKeyType(sequence: Sequence): Type {
  const { element } = sequence.type;
  return sequence.type.kind.endsWith("map") && element.kind === "pair" ? element.first : element;
}

function convertKey({ interpreter, sequence, args, line }: MethodContext): Result {
  expectCount(args, 1, line);
  const type = getKeyType(sequence);
  return { type, value: interpreter.convert({ ...args[0], isMoved: false }, type, line) };
}

/** Puts an entry where it belongs, unless its key is already there. */
function insertEntry({ interpreter, sequence, line }: MethodContext, cell: Cell): { cell: Cell; isNew: boolean } {
  const key = getKey(cell, sequence);
  const { kind } = sequence.type;
  if (kind !== "multiset") {
    const found = findByKey(interpreter, sequence, key, line);
    if (found !== -1) return { cell: sequence.cells[found], isNew: false };
  }
  const position = isUnordered(kind) ? sequence.cells.length : findEnd(interpreter, sequence, key, line);
  sequence.cells.splice(position, 0, cell);
  interpreter.checkSize(sequence.cells.length, line);
  interpreter.markChanged();
  return { cell, isNew: true };
}

function createEntry(context: MethodContext, key: Result, value: Result | null): Cell {
  const { interpreter, sequence, line } = context;
  const { element } = sequence.type;
  if (element.kind !== "pair") return interpreter.copyToCell(key, element, line);
  const second = value
    ? interpreter.copyToCell(value, element.second, line)
    : interpreter.createCell(element.second, interpreter.createDefault(element.second, true, line));
  return interpreter.createCell(
    element,
    interpreter.createPair(interpreter.copyToCell(key, element.first, line), second, "entry"),
  );
}

/** `scores[key]`, which also creates the entry when it's missing. */
export function getByKey(
  interpreter: Interpreter,
  sequence: Sequence,
  holder: Result,
  key: Result,
  line: number,
): Result {
  const context = { interpreter, holder, sequence, args: [key], line };
  const found = interpreter.runQuietly(() => {
    const converted = { ...convertKey(context), cell: undefined };
    const position = findByKey(interpreter, sequence, converted, line);
    if (position !== -1) return sequence.cells[position];
    if (holder.isConst) {
      throw new CodeError("`[ ]` could add a key to this `const` map. Use `at(…)` or `find(…)`.", line);
    }
    return insertEntry(context, createEntry(context, converted, null)).cell;
  });
  return { ...toResult((found.value as StructValue).fields.get("second")!), isConst: holder.isConst };
}

function expectCount(args: Result[], count: number, line: number): void {
  if (args.length !== count) {
    throw new CodeError(`This needs ${count === 1 ? "1 value" : `${count} values`}, not ${args.length}.`, line);
  }
}

/** Taking something out of an empty container is undefined in C++, and often crashes. */
function expectItems(sequence: Sequence, action: string, line: number): void {
  if (sequence.cells.length === 0) {
    throw new CodeError(
      `The ${sequence.type.kind} is empty, so there is nothing to ${action}. Check \`empty()\` first.`,
      line,
    );
  }
}

/** A full vector moves everything to a bigger place, and old pointers stop working. */
function insertAt({ interpreter, sequence, line }: MethodContext, position: number, cells: Cell[]): void {
  const { kind } = sequence.type;
  sequence.cells.splice(position, 0, ...cells);
  const { length } = sequence.cells;
  interpreter.checkSize(length, line);
  if (kind !== "list") {
    const isFull = kind === "vector" && length > sequence.capacity;
    if (isFull) {
      sequence.capacity = Math.max(length, sequence.capacity * 2);
      interpreter.renewCells(sequence, 0);
    } else if (position + cells.length < length && position > 0) {
      interpreter.renewCells(sequence, position + cells.length);
    }
  }
  interpreter.markChanged();
}

function removeAt({ interpreter, sequence }: MethodContext, position: number, count = 1): void {
  for (const cell of sequence.cells.splice(position, count)) interpreter.endCell(cell, "moved");
  if (isIndexed(sequence.type.kind) && position > 0) interpreter.renewCells(sequence, position);
  interpreter.markChanged();
}

function pushBack(context: MethodContext): Result {
  const { interpreter, sequence, args, line } = context;
  expectCount(args, 1, line);
  insertAt(context, sequence.cells.length, [interpreter.copyToCell(args[0], sequence.type.element, line)]);
  return NOTHING;
}

function pushFront(context: MethodContext): Result {
  const { interpreter, sequence, args, line } = context;
  expectCount(args, 1, line);
  insertAt(context, 0, [interpreter.copyToCell(args[0], sequence.type.element, line)]);
  return NOTHING;
}

/** `emplace_back(1, 2)` builds the element from its parts. */
function buildElement({ interpreter, sequence, args, line }: MethodContext): Result {
  const { element } = sequence.type;
  if (args.length === 1 && areSameTypes(args[0].type, element)) return args[0];
  return { type: element, value: interpreter.construct(element, args, false, line) };
}

const emplaceWith =
  (method: Method): Method =>
  (context) =>
    method({ ...context, args: [buildElement(context)] });

function popBack(context: MethodContext): Result {
  expectItems(context.sequence, "remove", context.line);
  expectCount(context.args, 0, context.line);
  removeAt(context, context.sequence.cells.length - 1);
  return NOTHING;
}

function popFront(context: MethodContext): Result {
  expectItems(context.sequence, "remove", context.line);
  expectCount(context.args, 0, context.line);
  removeAt(context, 0);
  return NOTHING;
}

function readFront({ sequence, holder, line }: MethodContext): Result {
  expectItems(sequence, "read", line);
  return { ...toResult(sequence.cells[0]), isConst: holder.isConst };
}

function readBack({ sequence, holder, line }: MethodContext): Result {
  expectItems(sequence, "read", line);
  return { ...toResult(sequence.cells[sequence.cells.length - 1]), isConst: holder.isConst };
}

const size: Method = ({ sequence }) => toSize(sequence.cells.length);
const isEmpty: Method = ({ sequence }) => ({ type: BOOL, value: sequence.cells.length === 0 ? 1 : 0 });

function clear({ interpreter, sequence }: MethodContext): Result {
  for (const cell of sequence.cells) interpreter.endCell(cell, "moved");
  sequence.cells = [];
  interpreter.markChanged();
  return NOTHING;
}

function getEntry({ interpreter, sequence, args, line }: MethodContext): number {
  const { position, sequence: owner } = interpreter.getPosition(args[0], line);
  if (owner !== sequence) throw new CodeError("This iterator belongs to another container.", line);
  return position;
}

function erase(context: MethodContext): Result {
  const { interpreter, sequence, args, line } = context;
  const { kind } = sequence.type;
  if (args.length === 2 && args[0].type.kind === "iterator") {
    const cells = interpreter.getRange(args[0], args[1], line);
    const position = cells.length > 0 ? sequence.cells.indexOf(cells[0]) : getEntry(context);
    removeAt(context, position, cells.length);
    return toIterator(sequence, sequence.cells[position]);
  }
  if (args[0]?.type.kind === "iterator") {
    expectCount(args, 1, line);
    const position = getEntry(context);
    if (position === sequence.cells.length) throw new CodeError("There is nothing to erase at the end.", line);
    removeAt(context, position);
    return toIterator(sequence, sequence.cells[position]);
  }
  if (isKeyed(kind)) {
    const key = convertKey(context);
    let count = 0;
    for (let found = findByKey(interpreter, sequence, key, line); found !== -1; found = findByKey(interpreter, sequence, key, line)) {
      removeAt(context, found);
      count += 1;
    }
    return toSize(count);
  }
  throw new CodeError("`erase` needs an iterator, like `nums.begin() + 2`.", line);
}

function insert(context: MethodContext): Result {
  const { interpreter, sequence, args, line } = context;
  const position = args[0]?.type.kind === "iterator" ? getEntry(context) : -1;
  if (position === -1 || args.length < 2) {
    throw new CodeError("`insert` needs an iterator and a value, like `nums.insert(nums.begin(), 5)`.", line);
  }
  const { element } = sequence.type;
  let cells: Cell[];
  if (args.length === 3 && args[1].type.kind === "iterator") {
    cells = interpreter.getRange(args[1], args[2], line).map((cell) => interpreter.copyToCell(toResult(cell), element, line));
  } else if (args.length === 3) {
    const count = interpreter.readCount(args[1], line);
    cells = Array.from({ length: count }, () => interpreter.copyToCell(args[2], element, line));
  } else {
    expectCount(args, 2, line);
    cells = [interpreter.copyToCell(args[1], element, line)];
  }
  insertAt(context, position, cells);
  return toIterator(sequence, sequence.cells[position]);
}

function resize(context: MethodContext): Result {
  const { interpreter, sequence, args, line } = context;
  const count = interpreter.readCount(args[0], line);
  const { element } = sequence.type;
  if (count < sequence.cells.length) removeAt(context, count, sequence.cells.length - count);
  else if (count > sequence.cells.length) {
    const missing = Array.from({ length: count - sequence.cells.length }, () =>
      args[1]
        ? interpreter.copyToCell(args[1], element, line)
        : interpreter.createCell(element, interpreter.createDefault(element, true, line)),
    );
    insertAt(context, sequence.cells.length, missing);
  }
  return NOTHING;
}

function assignValues(context: MethodContext): Result {
  const { interpreter, sequence, args, line } = context;
  const value = interpreter.construct(sequence.type, args, false, line) as Sequence;
  clear(context);
  sequence.cells = value.cells;
  sequence.capacity = Math.max(sequence.capacity, value.cells.length);
  return NOTHING;
}

function swapAll({ interpreter, sequence, args, line }: MethodContext): Result {
  expectCount(args, 1, line);
  const other = interpreter.read(args[0], line);
  if (!(other instanceof Sequence) || !args[0].cell) throw new CodeError("`swap` needs another container.", line);
  [sequence.cells, other.cells] = [other.cells, sequence.cells];
  [sequence.capacity, other.capacity] = [other.capacity, sequence.capacity];
  interpreter.markChanged();
  return NOTHING;
}

const readAt: Method = ({ interpreter, sequence, holder, args, line }) => {
  expectCount(args, 1, line);
  return interpreter.getElement(sequence, holder, args[0], line);
};

const begin: Method = ({ sequence }) => toIterator(sequence, sequence.cells[0]);
const end: Method = ({ sequence }) => toIterator(sequence, null);
const reversedBegin: Method = ({ sequence }) => ({
  type: getIteratorType(sequence, true),
  value: new Place(sequence.cells.at(-1) ?? null, sequence),
});
const reversedEnd: Method = ({ sequence }) => ({
  type: getIteratorType(sequence, true),
  value: new Place(null, sequence),
});

/** Rearranges a heap the way `push_heap` does: the new value moves up while it wins. */
export function moveUp(interpreter: Interpreter, cells: Cell[], start: number, comparator: Sequence["comparator"], line: number): void {
  let position = start;
  while (position > 0) {
    const parent = (position - 1) >> 1;
    if (!comesBefore(interpreter, comparator, toResult(cells[parent]), toResult(cells[position]), line)) return;
    interpreter.swapCells(cells[parent], cells[position]);
    position = parent;
  }
}

/** The value at the top moves down while a child wins against it. */
export function moveDown(
  interpreter: Interpreter,
  cells: Cell[],
  start: number,
  length: number,
  comparator: Sequence["comparator"],
  line: number,
): void {
  let position = start;
  for (;;) {
    let child = position * 2 + 1;
    if (child >= length) return;
    const hasRight = child + 1 < length;
    if (hasRight && comesBefore(interpreter, comparator, toResult(cells[child]), toResult(cells[child + 1]), line)) {
      child += 1;
    }
    if (!comesBefore(interpreter, comparator, toResult(cells[position]), toResult(cells[child]), line)) return;
    interpreter.swapCells(cells[position], cells[child]);
    position = child;
  }
}

const pushToHeap: Method = (context) => {
  const { interpreter, sequence, line } = context;
  pushBack(context);
  moveUp(interpreter, sequence.cells, sequence.cells.length - 1, sequence.comparator, line);
  return NOTHING;
};

const popFromHeap: Method = (context) => {
  const { interpreter, sequence, line } = context;
  const { cells } = sequence;
  expectItems(sequence, "remove", line);
  interpreter.swapCells(cells[0], cells[cells.length - 1]);
  popBack(context);
  moveDown(interpreter, sequence.cells, 0, sequence.cells.length, sequence.comparator, line);
  return NOTHING;
};

const insertKey: Method = (context) => {
  const { interpreter, sequence, args, line } = context;
  const { kind, element } = sequence.type;
  if (args.length === 2 && args[0].type.kind === "iterator" && areSameTypes(args[0].type, args[1].type)) {
    for (const cell of interpreter.getRange(args[0], args[1], line)) {
      insertKey({ ...context, args: [toResult(cell)] });
    }
    return NOTHING;
  }
  expectCount(args, 1, line);
  const item = interpreter.copyToCell(args[0], element, line);
  if (item.value instanceof StructValue && element.kind === "pair" && kind.endsWith("map")) {
    const { fields } = item.value;
    item.value = interpreter.createPair(fields.get("first")!, fields.get("second")!, "entry");
  }
  const { cell, isNew } = insertEntry(context, item);
  if (kind === "multiset") return toIterator(sequence, cell);
  const iterator = toIterator(sequence, cell);
  return {
    type: { kind: "pair", first: iterator.type, second: BOOL },
    value: interpreter.createPair(
      interpreter.createCell(iterator.type, iterator.value),
      interpreter.createCell(BOOL, isNew ? 1 : 0),
    ),
  };
};

const find: Method = (context) => {
  const { interpreter, sequence, line } = context;
  const position = findByKey(interpreter, sequence, convertKey(context), line);
  return toIterator(sequence, position === -1 ? null : sequence.cells[position]);
};

const count: Method = (context) => {
  const { interpreter, sequence, line } = context;
  const key = convertKey(context);
  if (sequence.type.kind === "multiset") {
    return toSize(findEnd(interpreter, sequence, key, line) - findStart(interpreter, sequence, key, line));
  }
  return toSize(findByKey(interpreter, sequence, key, line) === -1 ? 0 : 1);
};

const COMMON: Record<string, Method> = { size, empty: isEmpty };
const WALKABLE: Record<string, Method> = {
  ...COMMON, begin, end, cbegin: begin, cend: end, rbegin: reversedBegin, rend: reversedEnd,
};
const BACK: Record<string, Method> = {
  push_back: pushBack, emplace_back: emplaceWith(pushBack), pop_back: popBack, front: readFront, back: readBack,
  insert, erase, clear, resize, assign: assignValues, swap: swapAll,
};
const FRONT: Record<string, Method> = {
  push_front: pushFront, emplace_front: emplaceWith(pushFront), pop_front: popFront,
};

const KEYED: Record<string, Method> = {
  ...COMMON, begin, end, cbegin: begin, cend: end, clear, find, count, erase, insert: insertKey, swap: swapAll,
  emplace: (context) =>
    insertKey(
      context.sequence.type.element.kind === "pair" && context.args.length === 2
        ? {
            ...context,
            args: [{
              type: context.sequence.type.element,
              value: context.interpreter.construct(context.sequence.type.element, context.args, false, context.line),
            }],
          }
        : { ...context, args: [buildElement(context)] },
    ),
};

const SORTED: Record<string, Method> = {
  ...KEYED,
  rbegin: reversedBegin,
  rend: reversedEnd,
  lower_bound: (context) => {
    const { interpreter, sequence, line } = context;
    return toIterator(sequence, sequence.cells[findStart(interpreter, sequence, convertKey(context), line)]);
  },
  upper_bound: (context) => {
    const { interpreter, sequence, line } = context;
    return toIterator(sequence, sequence.cells[findEnd(interpreter, sequence, convertKey(context), line)]);
  },
};

const MAP: Record<string, Method> = {
  at: (context) => {
    const { interpreter, sequence, holder, line } = context;
    const position = findByKey(interpreter, sequence, convertKey(context), line);
    if (position === -1) throw new CodeError("`at` can't find this key, so the program stops.", line);
    const entry = sequence.cells[position].value as StructValue;
    return { ...toResult(entry.fields.get("second")!), isConst: holder.isConst };
  },
};

function findText({ interpreter, sequence, args, line }: MethodContext, isLast: boolean): Result {
  const text = readText(sequence);
  const wanted = args[0].type.kind === "char"
    ? String.fromCharCode(Number(interpreter.read(args[0], line)))
    : readText(interpreter.read(args[0], line));
  const start = args[1] ? interpreter.readCount(args[1], line) : 0;
  const index = isLast ? text.lastIndexOf(wanted) : start > text.length ? -1 : text.indexOf(wanted, start);
  return { type: SIZE, value: index === -1 ? NOT_FOUND : BigInt(index) };
}

/** `npos` means "until the end". */
function readLength({ interpreter, args, sequence, line }: MethodContext, position: number, start: number): number {
  const rest = sequence.cells.length - start;
  if (!args[position]) return rest;
  const length = interpreter.readNumber(args[position], line);
  return Number(length) < 0 || length > BigInt(rest) ? rest : Number(length);
}

const STRING: Record<string, Method> = {
  ...WALKABLE, ...BACK, at: readAt, length: size,
  substr: (context) => {
    const { interpreter, sequence, args, line } = context;
    const start = args[0] ? interpreter.readCount(args[0], line) : 0;
    if (start > sequence.cells.length) throw new CodeError("`substr` starts after the end of the text.", line);
    const text = new Sequence(TEXT);
    text.cells = sequence.cells
      .slice(start, start + readLength(context, 1, start))
      .map((cell) => interpreter.createCell(cell.type, cell.value, cell.bead));
    return { type: TEXT, value: text };
  },
  find: (context) => findText(context, false),
  rfind: (context) => findText(context, true),
  append: (context) => {
    const { interpreter, holder, sequence, args, line } = context;
    const [first, second] = args;
    if (args.length === 2) {
      const times = interpreter.readCount(first, line);
      for (let index = 0; index < times; index += 1) pushBack({ ...context, args: [second] });
      return holder;
    }
    if (first.type.kind === "char") {
      pushBack(context);
      return holder;
    }
    const value = interpreter.read(first, line);
    const added = value instanceof Sequence ? (interpreter.copyValue(value) as Sequence) : writeText(interpreter, readText(value));
    if (first.type.kind !== "string" && first.type.kind !== "literal") {
      throw new CodeError(`A \`string\` can't add \`${describeType(first.type)}\`. Use \`to_string(…)\` first.`, line);
    }
    insertAt(context, sequence.cells.length, added.cells);
    return holder;
  },
  erase: (context) => {
    const { interpreter, holder, sequence, args, line } = context;
    if (args[0]?.type.kind === "iterator") return erase(context);
    const start = args[0] ? interpreter.readCount(args[0], line) : 0;
    if (start > sequence.cells.length) throw new CodeError("`erase` starts after the end of the text.", line);
    removeAt(context, start, readLength(context, 1, start));
    return holder;
  },
  insert: (context) => {
    const { interpreter, holder, sequence, args, line } = context;
    if (args[0]?.type.kind === "iterator") return insert(context);
    expectCount(args, 2, line);
    const position = interpreter.readCount(args[0], line);
    if (position > sequence.cells.length) throw new CodeError("`insert` starts after the end of the text.", line);
    insertAt(context, position, writeText(interpreter, readText(interpreter.read(args[1], line))).cells);
    return holder;
  },
};

const LIST: Record<string, Method> = {
  ...WALKABLE, ...BACK, ...FRONT,
  reverse: ({ interpreter, sequence }) => {
    sequence.cells.reverse();
    interpreter.markChanged();
    return NOTHING;
  },
  sort: ({ interpreter, sequence, args, line }) => {
    sequence.cells.sort((left, right) => {
      if (comesBefore(interpreter, args[0]?.value, toResult(left), toResult(right), line)) return -1;
      return comesBefore(interpreter, args[0]?.value, toResult(right), toResult(left), line) ? 1 : 0;
    });
    interpreter.markChanged();
    return NOTHING;
  },
  remove: (context) => {
    const { interpreter, sequence, args, line } = context;
    expectCount(args, 1, line);
    const wanted: Result = { type: args[0].type, value: interpreter.read(args[0], line) };
    for (let position = sequence.cells.length - 1; position >= 0; position -= 1) {
      if (compareValues(interpreter, toResult(sequence.cells[position]), wanted, line, true) === 0) {
        removeAt(context, position);
      }
    }
    return NOTHING;
  },
};

const METHODS: Record<SequenceType["kind"], Record<string, Method>> = {
  vector: {
    ...WALKABLE, ...BACK, at: readAt,
    capacity: ({ sequence }) => toSize(sequence.capacity),
    reserve: ({ interpreter, sequence, args, line }) => {
      const wanted = interpreter.readCount(args[0], line);
      if (wanted > sequence.capacity) {
        sequence.capacity = wanted;
        interpreter.renewCells(sequence, 0);
      }
      return NOTHING;
    },
  },
  array: {
    ...WALKABLE, at: readAt, front: readFront, back: readBack,
    fill: ({ interpreter, sequence, args, line }) => {
      expectCount(args, 1, line);
      for (const cell of sequence.cells) interpreter.assign(toResult(cell), args[0], line);
      return NOTHING;
    },
  },
  string: STRING,
  deque: { ...WALKABLE, ...BACK, ...FRONT, at: readAt },
  list: LIST,
  stack: { ...COMMON, push: pushBack, emplace: emplaceWith(pushBack), pop: popBack, top: readBack },
  queue: {
    ...COMMON, push: pushBack, emplace: emplaceWith(pushBack), pop: popFront, front: readFront, back: readBack,
  },
  priority_queue: {
    ...COMMON, push: pushToHeap, emplace: emplaceWith(pushToHeap), pop: popFromHeap,
    top: (context) => ({ ...readFront(context), isConst: true }),
  },
  set: SORTED,
  multiset: SORTED,
  map: { ...SORTED, ...MAP },
  unordered_set: KEYED,
  unordered_map: { ...KEYED, ...MAP },
};

const READING = new Set([
  "size", "empty", "length", "capacity", "begin", "end", "cbegin", "cend", "rbegin", "rend",
  "front", "back", "top", "at", "find", "rfind", "count", "substr", "lower_bound", "upper_bound",
]);

const HINTS: Record<string, string> = {
  contains: "`contains` is too new for this app. Use `count(…)`.",
  c_str: "`c_str` isn't supported here. A `string` prints without it.",
  data: "`data` isn't supported here. Use `begin()`.",
};

export function callMethod(
  interpreter: Interpreter,
  holder: Result,
  name: string,
  args: Result[],
  line: number,
): Result {
  if (holder.cell) interpreter.checkAlive(holder.cell, line);
  const sequence = (holder.cell ? holder.cell.value : holder.value) as Sequence;
  const { kind } = sequence.type;
  const method = METHODS[kind][name];
  if (!method) throw new CodeError(HINTS[name] ?? `A \`${kind}\` has no \`${name}\`.`, line);
  if (holder.isConst && !READING.has(name)) {
    throw new CodeError(`This ${kind} is \`const\`, so \`${name}\` can't change it.`, line);
  }
  return interpreter.runQuietly(() => method({ interpreter, holder, sequence, args, line }));
}
