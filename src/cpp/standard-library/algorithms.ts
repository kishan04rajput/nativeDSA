import { CodeError } from "../code-error";
import { toResult, type Interpreter } from "../interpreter";
import { calculate, convertNumber, getCommonKind, isDecimal, isNumberKind, printNumber } from "../numbers";
import { BOOL, describeType, INT, TEXT, VOID } from "../types";
import { ValueList, type Cell, type Place, type Result, type Value } from "../values";
import { moveDown, moveUp } from "./containers";
import { comesBefore, compareValues, readText, writeText } from "./values";

type StandardFunction = (interpreter: Interpreter, args: Result[], line: number) => Result;

const NOTHING: Result = { type: VOID, value: undefined };
const toBool = (isTrue: boolean): Result => ({ type: BOOL, value: isTrue ? 1 : 0 });

function expectCount(args: Result[], least: number, most: number, line: number): void {
  if (args.length >= least && args.length <= most) return;
  const wanted = least === most ? `${least}` : `${least} to ${most}`;
  throw new CodeError(`This function needs ${wanted} ${most === 1 ? "value" : "values"}, not ${args.length}.`, line);
}

/** An iterator to one of the cells of a range, or to its end. */
function pointTo(interpreter: Interpreter, start: Result, distance: number, line: number): Result {
  return interpreter.movePlace(interpreter.decay(start, line), distance, line);
}

type Contents = Pick<Cell, "value" | "bead" | "origin">;

const takeContents = ({ value, bead, origin }: Cell): Contents => ({ value, bead, origin });

/** Puts values back in a new order. Each one keeps its bead, so it can be seen moving. */
function rearrange(interpreter: Interpreter, cells: Cell[], contents: Contents[]): void {
  contents.forEach((content, position) => Object.assign(cells[position], content));
  interpreter.markChanged();
}

const readContents = (cells: Cell[], position: number, { value }: Contents): Result => ({
  type: cells[position].type,
  value,
});

function sortCells(interpreter: Interpreter, cells: Cell[], comparator: Value, line: number): void {
  const contents = cells.map(takeContents);
  const isBefore = (left: Contents, right: Contents) =>
    comesBefore(interpreter, comparator, readContents(cells, 0, left), readContents(cells, 0, right), line);
  contents.sort((left, right) => {
    interpreter.countStep(line);
    return isBefore(left, right) ? -1 : isBefore(right, left) ? 1 : 0;
  });
  rearrange(interpreter, cells, contents);
}

const sort: StandardFunction = (interpreter, args, line) => {
  expectCount(args, 2, 3, line);
  const { type } = args[0];
  if (type.kind === "iterator" && !["vector", "array", "string", "deque"].includes(type.container.kind)) {
    throw new CodeError(
      type.container.kind === "list" ? "A `list` sorts itself: `items.sort()`." : `A \`${type.container.kind}\` can't be sorted.`,
      line,
    );
  }
  sortCells(interpreter, interpreter.getRange(args[0], args[1], line), args[2]?.value, line);
  return NOTHING;
};

const swap: StandardFunction = (interpreter, args, line) => {
  expectCount(args, 2, 2, line);
  const [left, right] = args;
  if (!left.cell || !right.cell) throw new CodeError("`swap` needs two variables.", line);
  if (left.isConst || right.isConst) throw new CodeError("This is `const`, so it can't change.", line);
  if (describeType(left.type) !== describeType(right.type)) {
    throw new CodeError(
      `\`swap\` needs two values of the same type, not \`${describeType(left.type)}\` and \`${describeType(right.type)}\`.`,
      line,
    );
  }
  interpreter.checkAlive(left.cell, line);
  interpreter.checkAlive(right.cell, line);
  interpreter.swapCells(left.cell, right.cell);
  return NOTHING;
};

/** `min(a, b)`, `min({a, b, c})`, and the same with a comparator. */
const pickExtreme =
  (isMinimum: boolean): StandardFunction =>
  (interpreter, args, line) => {
    expectCount(args, 1, 3, line);
    const [first] = args;
    const isList = first.value instanceof ValueList;
    const items = isList ? (first.value as ValueList).items : args.slice(0, 2);
    const comparator = (isList ? args[1] : args[2])?.value;
    if (items.length === 0 || (!isList && items.length < 2)) throw new CodeError("This needs at least two values.", line);
    for (const item of items) {
      if (describeType(item.type) !== describeType(items[0].type)) {
        throw new CodeError(
          `\`${isMinimum ? "min" : "max"}\` needs values of the same type, not \`${describeType(items[0].type)}\` and \`${describeType(item.type)}\`.`,
          line,
        );
      }
    }
    let best = items[0];
    for (const item of items.slice(1)) {
      const isBetter = isMinimum
        ? comesBefore(interpreter, comparator, item, best, line)
        : comesBefore(interpreter, comparator, best, item, line);
      if (isBetter) best = item;
    }
    return { type: best.type, value: interpreter.read(best, line), cell: best.cell, isConst: true };
  };

const findExtreme =
  (isMinimum: boolean): StandardFunction =>
  (interpreter, args, line) => {
    expectCount(args, 2, 3, line);
    const cells = interpreter.getRange(args[0], args[1], line);
    let best = 0;
    for (let position = 1; position < cells.length; position += 1) {
      const [left, right] = isMinimum ? [position, best] : [best, position];
      if (comesBefore(interpreter, args[2]?.value, toResult(cells[left]), toResult(cells[right]), line)) best = position;
    }
    return pointTo(interpreter, args[0], best, line);
  };

const findBound =
  (isUpper: boolean): StandardFunction =>
  (interpreter, args, line) => {
    expectCount(args, 3, 4, line);
    const cells = interpreter.getRange(args[0], args[1], line);
    let low = 0;
    let high = cells.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      const item = toResult(cells[middle]);
      const goesRight = isUpper
        ? !comesBefore(interpreter, args[3]?.value, args[2], item, line)
        : comesBefore(interpreter, args[3]?.value, item, args[2], line);
      if (goesRight) low = middle + 1;
      else high = middle;
    }
    return pointTo(interpreter, args[0], low, line);
  };

const matches = (interpreter: Interpreter, cell: Cell, wanted: Result, line: number) =>
  compareValues(interpreter, toResult(cell), wanted, line, true) === 0;

const readDecimal = (interpreter: Interpreter, args: Result[], line: number) => {
  expectCount(args, 1, 1, line);
  return Number(interpreter.readNumber(args[0], line));
};

const withDecimal =
  (calculateValue: (value: number) => number): StandardFunction =>
  (interpreter, args, line) => ({
    type: { kind: "double" },
    value: calculateValue(readDecimal(interpreter, args, line)),
  });

const testCharacter =
  (pattern: RegExp): StandardFunction =>
  (interpreter, args, line) =>
    toBool(pattern.test(String.fromCharCode(readDecimal(interpreter, args, line))));

const changeCharacter =
  (change: (text: string) => string): StandardFunction =>
  (interpreter, args, line) => ({
    type: INT,
    value: change(String.fromCharCode(readDecimal(interpreter, args, line))).charCodeAt(0),
  });

const parseText =
  (kind: "int" | "long long" | "double"): StandardFunction =>
  (interpreter, args, line) => {
    expectCount(args, 1, 1, line);
    const text = readText(interpreter.read(args[0], line));
    const pattern = kind === "double" ? /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/ : /^\s*[+-]?\d+/;
    const match = pattern.exec(text);
    if (!match) throw new CodeError(`"${text}" isn't a number, so the program stops.`, line);
    if (kind === "double") return { type: { kind }, value: Number(match[0]) };
    const value = BigInt(match[0].trim().replace("+", ""));
    if (BigInt.asIntN(kind === "int" ? 32 : 64, value) !== value) {
      throw new CodeError(`${value} doesn't fit in \`${kind}\`, so the program stops.`, line);
    }
    return { type: { kind }, value: convertNumber(value, kind, line) };
  };

const permute =
  (isNext: boolean): StandardFunction =>
  (interpreter, args, line) => {
    expectCount(args, 2, 2, line);
    const cells = interpreter.getRange(args[0], args[1], line);
    const isBefore = (left: number, right: number) => {
      const [first, second] = isNext ? [left, right] : [right, left];
      return comesBefore(interpreter, undefined, toResult(cells[first]), toResult(cells[second]), line);
    };
    let pivot = cells.length - 2;
    while (pivot >= 0 && !isBefore(pivot, pivot + 1)) pivot -= 1;
    if (pivot >= 0) {
      let other = cells.length - 1;
      while (!isBefore(pivot, other)) other -= 1;
      interpreter.swapCells(cells[pivot], cells[other]);
    }
    const tail = cells.slice(pivot + 1);
    rearrange(interpreter, tail, tail.map(takeContents).reverse());
    return toBool(pivot >= 0);
  };

const step =
  (direction: 1 | -1): StandardFunction =>
  (interpreter, args, line) => {
    expectCount(args, 1, 2, line);
    const distance = args[1] ? Number(interpreter.readNumber(args[1], line)) : 1;
    return pointTo(interpreter, args[0], direction * distance, line);
  };

export const STANDARD_FUNCTIONS: Record<string, StandardFunction | undefined> = Object.assign(
  Object.create(null) as Record<string, StandardFunction | undefined>,
  {
    swap,
    sort,
    stable_sort: sort,
    min: pickExtreme(true),
    max: pickExtreme(false),
    min_element: findExtreme(true),
    max_element: findExtreme(false),
    lower_bound: findBound(false),
    upper_bound: findBound(true),
    next: step(1),
    prev: step(-1),
    next_permutation: permute(true),
    prev_permutation: permute(false),
    sqrt: withDecimal(Math.sqrt),
    floor: withDecimal(Math.floor),
    ceil: withDecimal(Math.ceil),
    round: withDecimal((value) => Math.sign(value) * Math.round(Math.abs(value))),
    log2: withDecimal(Math.log2),
    log: withDecimal(Math.log),
    isdigit: testCharacter(/^\d$/),
    isalpha: testCharacter(/^[A-Za-z]$/),
    isalnum: testCharacter(/^[A-Za-z\d]$/),
    isspace: testCharacter(/^[ \t\n\r\v\f]$/),
    isupper: testCharacter(/^[A-Z]$/),
    islower: testCharacter(/^[a-z]$/),
    toupper: changeCharacter((text) => text.toUpperCase()),
    tolower: changeCharacter((text) => text.toLowerCase()),
    stoi: parseText("int"),
    stoll: parseText("long long"),
    stod: parseText("double"),

    iter_swap: (interpreter, args, line) => {
      expectCount(args, 2, 2, line);
      return swap(interpreter, args.map((arg) => interpreter.follow(arg, line)), line);
    },
    move: (interpreter, args, line) => {
      expectCount(args, 1, 1, line);
      const { type, cell } = args[0];
      return { type, value: interpreter.read(args[0], line), cell, isConst: true, isMoved: true };
    },
    reverse: (interpreter, args, line) => {
      expectCount(args, 2, 2, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      rearrange(interpreter, cells, cells.map(takeContents).reverse());
      return NOTHING;
    },
    rotate: (interpreter, args, line) => {
      expectCount(args, 3, 3, line);
      const front = interpreter.getRange(args[0], args[1], line);
      const back = interpreter.getRange(args[1], args[2], line);
      rearrange(interpreter, [...front, ...back], [...back, ...front].map(takeContents));
      return pointTo(interpreter, args[0], back.length, line);
    },
    binary_search: (interpreter, args, line) => {
      expectCount(args, 3, 4, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      const found = findBound(false)(interpreter, args, line).value as Place;
      const isFound =
        found.cell !== null && cells.includes(found.cell) &&
        !comesBefore(interpreter, args[3]?.value, args[2], toResult(found.cell), line);
      return toBool(isFound);
    },
    find: (interpreter, args, line) => {
      expectCount(args, 3, 3, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      const position = cells.findIndex((cell) => matches(interpreter, cell, args[2], line));
      return position === -1 ? args[1] : pointTo(interpreter, args[0], position, line);
    },
    count: (interpreter, args, line) => {
      expectCount(args, 3, 3, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      const count = cells.filter((cell) => matches(interpreter, cell, args[2], line)).length;
      return { type: { kind: "long long" }, value: BigInt(count) };
    },
    fill: (interpreter, args, line) => {
      expectCount(args, 3, 3, line);
      for (const cell of interpreter.getRange(args[0], args[1], line)) interpreter.assign(toResult(cell), args[2], line);
      return NOTHING;
    },
    iota: (interpreter, args, line) => {
      expectCount(args, 3, 3, line);
      let value: Result = { type: args[2].type, value: interpreter.readNumber(args[2], line) };
      for (const cell of interpreter.getRange(args[0], args[1], line)) {
        interpreter.assign(toResult(cell), value, line);
        value = interpreter.combine("+", value, { type: INT, value: 1 }, line);
      }
      return NOTHING;
    },
    accumulate: (interpreter, args, line) => {
      expectCount(args, 3, 4, line);
      const { type } = args[2];
      let total: Result = { type, value: interpreter.convert(args[2], type, line) };
      for (const cell of interpreter.getRange(args[0], args[1], line)) {
        const sum = args[3]
          ? interpreter.callValue(args[3].value, [total, toResult(cell)], line)
          : interpreter.combine("+", total, toResult(cell), line);
        total = { type, value: interpreter.convert(sum, type, line) };
      }
      return total;
    },
    is_sorted: (interpreter, args, line) => {
      expectCount(args, 2, 3, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      return toBool(
        cells.every(
          (cell, position) =>
            position === 0 ||
            !comesBefore(interpreter, args[2]?.value, toResult(cell), toResult(cells[position - 1]), line),
        ),
      );
    },
    unique: (interpreter, args, line) => {
      expectCount(args, 2, 2, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      const kept = cells.filter(
        (cell, position) => position === 0 || !matches(interpreter, cell, toResult(cells[position - 1]), line),
      );
      const rest = cells.filter((cell) => !kept.includes(cell));
      rearrange(interpreter, cells, [...kept, ...rest].map(takeContents));
      return pointTo(interpreter, args[0], kept.length, line);
    },
    distance: (interpreter, args, line) => {
      expectCount(args, 2, 2, line);
      return { type: { kind: "long long" }, value: BigInt(interpreter.getRange(args[0], args[1], line).length) };
    },
    advance: (interpreter, args, line) => {
      expectCount(args, 2, 2, line);
      const distance = Number(interpreter.readNumber(args[1], line));
      interpreter.assign(args[0], interpreter.movePlace(args[0], distance, line), line);
      return NOTHING;
    },
    make_heap: (interpreter, args, line) => {
      expectCount(args, 2, 3, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      for (let start = (cells.length >> 1) - 1; start >= 0; start -= 1) {
        moveDown(interpreter, cells, start, cells.length, args[2]?.value, line);
      }
      return NOTHING;
    },
    push_heap: (interpreter, args, line) => {
      expectCount(args, 2, 3, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      moveUp(interpreter, cells, cells.length - 1, args[2]?.value, line);
      return NOTHING;
    },
    pop_heap: (interpreter, args, line) => {
      expectCount(args, 2, 3, line);
      const cells = interpreter.getRange(args[0], args[1], line);
      if (cells.length === 0) throw new CodeError("The heap is empty.", line);
      interpreter.swapCells(cells[0], cells[cells.length - 1]);
      moveDown(interpreter, cells, 0, cells.length - 1, args[2]?.value, line);
      return NOTHING;
    },
    sort_heap: (interpreter, args, line) => {
      expectCount(args, 2, 3, line);
      sortCells(interpreter, interpreter.getRange(args[0], args[1], line), args[2]?.value, line);
      return NOTHING;
    },
    make_pair: (interpreter, args, line) => {
      expectCount(args, 2, 2, line);
      const [first, second] = args.map((arg) =>
        interpreter.copyToCell(arg, arg.type.kind === "literal" ? TEXT : { kind: "auto" }, line),
      );
      return { type: { kind: "pair", first: first.type, second: second.type }, value: interpreter.createPair(first, second) };
    },
    to_string: (interpreter, args, line) => {
      expectCount(args, 1, 1, line);
      const value = interpreter.readNumber(args[0], line);
      const kind = args[0].type.kind;
      if (!isNumberKind(kind)) return NOTHING;
      // A `char` turns into its number here, like in C++.
      const text = isDecimal(kind) ? Number(value).toFixed(6) : printNumber(value, kind === "char" ? "int" : kind);
      return { type: TEXT, value: writeText(interpreter, text) };
    },
    abs: (interpreter, args, line) => {
      expectCount(args, 1, 1, line);
      const value = interpreter.readNumber(args[0], line);
      if (Number(value) >= 0) return interpreter.combine("+", { type: args[0].type, value }, { type: INT, value: 0 }, line);
      return interpreter.combine("-", { type: INT, value: 0 }, { type: args[0].type, value }, line);
    },
    pow: (interpreter, args, line) => {
      expectCount(args, 2, 2, line);
      const [base, exponent] = args.map((arg) => Number(interpreter.readNumber(arg, line)));
      return { type: { kind: "double" }, value: base ** exponent };
    },
    gcd: (interpreter, args, line) => {
      expectCount(args, 2, 2, line);
      const [first, second] = args;
      let left = { kind: first.type.kind as "int", value: interpreter.readNumber(first, line) };
      let right = { kind: second.type.kind as "int", value: interpreter.readNumber(second, line) };
      while (Number(right.value) !== 0) [left, right] = [right, calculate("%", left, right, line) as typeof left];
      const kind = getCommonKind(first.type.kind as "int", second.type.kind as "int");
      const value = convertNumber(left.value, kind, line);
      return { type: { kind }, value: value < 0 ? -value : value };
    },
  } satisfies Record<string, StandardFunction>,
);
