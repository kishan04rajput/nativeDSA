import type { FunctionDefinition, StructDefinition, Type } from "./syntax";
import type { SequenceType } from "./types";

/** Anything in the memory of a program, which gets copied before new code runs. */
export abstract class MemoryNode {}

/** `long long` and `size_t` are bigint, so they keep all of their 64 bits. */
export type Value =
  | number
  | bigint
  /** Text between quotes that isn't a `string` yet. */
  | string
  | Sequence
  | StructValue
  | Place
  | Closure
  | OrderFunction
  | ValueList
  /** A variable that nobody gave a value. */
  | undefined;

/** One spot in memory that holds a value. */
export class Cell extends MemoryNode {
  /** Why nobody may use this spot any more. */
  ending: "deleted" | "moved" | "out of scope" | null = null;

  constructor(
    /** Stays with the spot. Pointers use it. */
    readonly address: number,
    /** Stays with the value, also when `swap` or `sort` takes it to another spot. */
    public bead: number,
    readonly type: Type,
    public value: Value,
    /** The bead that this value was copied from. */
    public origin: number | null = null,
  ) {
    super();
  }
}

/** Every container of the standard library, and plain arrays. */
export class Sequence extends MemoryNode {
  cells: Cell[] = [];
  capacity = 0;
  comparator: Value = undefined;

  constructor(readonly type: SequenceType) {
    super();
  }
}

/** A `struct`, or a `pair` with the fields `first` and `second`. */
export class StructValue extends MemoryNode {
  fields = new Map<string, Cell>();

  constructor(readonly name: string) {
    super();
  }
}

/** Where a pointer or an iterator points. */
export class Place extends MemoryNode {
  constructor(
    /** Null for `nullptr`, and for the end of a container. */
    readonly cell: Cell | null,
    readonly sequence: Sequence | null = null,
  ) {
    super();
  }
}

export class Variable extends MemoryNode {
  constructor(
    readonly cell: Cell,
    readonly isConst: boolean,
    readonly isReference: boolean,
  ) {
    super();
  }
}

export type Scope = Map<string, Variable>;

/** A function that is used as a value. */
export class Closure extends MemoryNode {
  constructor(
    readonly definition: FunctionDefinition,
    readonly scopes: Scope[],
  ) {
    super();
  }
}

/** `less<int>()` and `greater<int>()`. */
export class OrderFunction extends MemoryNode {
  constructor(readonly name: "less" | "greater") {
    super();
  }
}

/** `{1, 2, 3}` before it becomes a container or a struct. */
export class ValueList extends MemoryNode {
  constructor(readonly items: Result[]) {
    super();
  }
}

/** What an expression gives. */
export type Result = {
  type: Type;
  value: Value;
  /** Set when the expression names a spot that can be assigned to. */
  cell?: Cell;
  isConst?: boolean;
  /** Part of a container or struct, so looking at it is worth showing. */
  isElement?: boolean;
  /** `move(…)` was called, so the value may be taken instead of copied. */
  isMoved?: boolean;
};

/** Everything that code has created so far. */
export class Program extends MemoryNode {
  globals: Scope = new Map();
  /** One name can belong to several functions with different parameters. */
  functions = new Map<string, FunctionDefinition[]>();
  structs = new Map<string, StructDefinition>();
  aliases = new Map<string, Type>();
  /** What `new` created and `delete` hasn't removed. */
  heap: Cell[] = [];
  /** Which variables outside of functions were used as an index, by the address of the container. */
  indexNames = new Map<number, string[]>();
  /** Every piece of code that ran, to show the lines of its functions later. */
  sources = new Map<number, string>();
  nextNumber = 1;
}

/** Copies memory and keeps every connection inside it. Works without recursion, for long lists. */
export function copyMemory<Root extends MemoryNode>(root: Root): Root {
  const copies = new Map<object, object>();
  const unfinished: [object, object][] = [];

  const copy = (value: unknown): unknown => {
    const isMemory = Array.isArray(value) || value instanceof Map || value instanceof MemoryNode;
    if (!isMemory) return value;
    const finished = copies.get(value);
    if (finished) return finished;
    const empty: object = Array.isArray(value)
      ? []
      : value instanceof Map
        ? new Map()
        : Object.create(Object.getPrototypeOf(value));
    copies.set(value, empty);
    unfinished.push([value, empty]);
    return empty;
  };

  const rootCopy = copy(root) as Root;
  for (let pair = unfinished.pop(); pair; pair = unfinished.pop()) {
    const [source, target] = pair;
    if (Array.isArray(source)) {
      for (const item of source) (target as unknown[]).push(copy(item));
    } else if (source instanceof Map) {
      for (const [key, value] of source) (target as Map<unknown, unknown>).set(copy(key), copy(value));
    } else {
      for (const [key, value] of Object.entries(source)) {
        (target as Record<string, unknown>)[key] = copy(value);
      }
    }
  }
  return rootCopy;
}
