import { CodeError } from "./code-error";
import { viewMemory, type MemoryView } from "./memory-view";
import {
  calculate,
  convertNumber,
  invertBits,
  isNumberKind,
  negate,
  printNumber,
} from "./numbers";
import { STANDARD_FUNCTIONS } from "./standard-library/algorithms";
import { callMethod, getByKey } from "./standard-library/containers";
import { compareValues, joinTexts, readText, writeText } from "./standard-library/values";
import type {
  Declarator,
  Expression,
  FunctionDefinition,
  Statement,
  StructDefinition,
  Type,
} from "./syntax";
import {
  areSameTypes,
  BOOL,
  describeType,
  isIndexed,
  isKeyed,
  isSequenceType,
  TEXT,
  VOID,
  type SequenceType,
} from "./types";
import {
  Cell,
  Closure,
  OrderFunction,
  Place,
  Sequence,
  StructValue,
  ValueList,
  Variable,
  type Program,
  type Result,
  type Scope,
  type Value,
} from "./values";

export type Moment = {
  /** `look` compares without changing anything. */
  kind: "change" | "look" | "call" | "return";
  /** The piece of code that is running, and the line in it. */
  source: number;
  line: number;
  memory: MemoryView;
  /** Beads that the code just read to make a decision. */
  looked: number[];
  /** Everything printed so far. */
  output: string;
};

export type Frame = {
  name: string;
  source: number;
  /** The innermost scope is the last one. */
  scopes: Scope[];
  /** The struct that a method belongs to. */
  self: Cell | null;
  /** Scopes that a `return` left. What it returns can still be in there. */
  left: Scope[];
  /** Which variables this function used as an index, by the address of the container. */
  indexNames: Map<number, string[]>;
};

const STEP_LIMIT = 400_000;
const MOMENT_LIMIT = 1500;
const DEPTH_LIMIT = 150;
const SIZE_LIMIT = 5000;

type Ending = "break" | "continue" | "return" | undefined;

const RESULT_VOID: Result = { type: VOID, value: undefined };

/** Runs parsed code on a program, and changes that program. */
export class Interpreter {
  readonly moments: Moment[] = [];
  readonly frames: Frame[];
  output = "";
  isTrimmed = false;
  private stepCount = 0;
  private hasChanged = false;
  private looked = new Set<number>();
  /** Above 0 while the standard library works, which counts as a single moment. */
  private quietDepth = 0;
  private returned: Result = RESULT_VOID;
  private format = { precision: 6, isFixed: false };

  constructor(
    readonly program: Program,
    /** Outside of functions, numbers start at 0. At the prompt there is no outside. */
    private readonly areGlobalsZero: boolean,
    source: number,
  ) {
    this.frames = [{ name: "main", source, scopes: [program.globals], self: null, left: [], indexNames: program.indexNames }];
  }

  // Moments

  private get frame(): Frame {
    return this.frames[this.frames.length - 1];
  }

  markChanged(): void {
    this.hasChanged = true;
  }

  private recordLook(line: number): void {
    if (this.hasChanged) this.record("change", line);
    else if (this.looked.size > 0) this.record("look", line);
  }

  private recordChange(line: number): void {
    if (this.hasChanged) this.record("change", line);
    // Reading without a decision isn't worth a moment.
    else if (this.quietDepth === 0) this.looked.clear();
  }

  private record(kind: Moment["kind"], line: number): void {
    if (this.quietDepth > 0) return;
    if (this.moments.length < MOMENT_LIMIT) {
      this.moments.push({
        kind,
        source: this.frame.source,
        line,
        memory: viewMemory(this.program, this.frames),
        looked: [...this.looked],
        output: this.output,
      });
    } else {
      this.isTrimmed = true;
    }
    this.hasChanged = false;
    this.looked.clear();
  }

  /** Always shows how the code ended, also when it had too many moments. */
  finish(line: number): void {
    if (this.hasChanged || this.isTrimmed) {
      this.moments.length = Math.min(this.moments.length, MOMENT_LIMIT - 1);
      this.quietDepth = 0;
      this.record("change", line);
    }
  }

  runQuietly<Outcome>(work: () => Outcome): Outcome {
    this.quietDepth += 1;
    try {
      return work();
    } finally {
      this.quietDepth -= 1;
    }
  }

  countStep(line: number): void {
    this.stepCount += 1;
    if (this.stepCount > STEP_LIMIT) {
      throw new CodeError("This runs for very long. Is there a loop that never ends?", line);
    }
  }

  checkSize(size: number, line: number): void {
    if (size > SIZE_LIMIT) {
      throw new CodeError(`Containers here hold at most ${SIZE_LIMIT} values.`, line);
    }
  }

  // Memory

  createCell(type: Type, value: Value, origin: number | null = null): Cell {
    const number = this.program.nextNumber++;
    return new Cell(number, number, type, value, origin);
  }

  /** A new spot that holds its own copy of a value. */
  copyToCell(source: Result, type: Type, line: number): Cell {
    const value = this.convert(source, type, line);
    return this.createCell(this.getStoredType(type, source, line), value, source.cell?.bead ?? null);
  }

  private getStoredType(type: Type, source: Result, line: number): Type {
    if (type.kind !== "auto") return type;
    if (source.type.kind === "void") throw new CodeError("This function doesn't return anything.", line);
    if (source.type.kind === "list-of-values") {
      throw new CodeError("`auto` can't tell which container you mean. Write its type.", line);
    }
    return source.type;
  }

  /** Reads a value and refuses the ones that would be garbage in a real program. */
  read(result: Result, line: number): Value {
    const { cell } = result;
    if (!cell) {
      if (result.type.kind === "void") throw new CodeError("This function doesn't return anything.", line);
      return result.value;
    }
    this.checkAlive(cell, line);
    if (cell.value === undefined) {
      throw new CodeError("This reads a variable that has no value yet. Give it one first.", line);
    }
    if (result.isElement) this.looked.add(cell.bead);
    return cell.value;
  }

  checkAlive(cell: Cell, line: number): void {
    if (cell.ending === null) return;
    const reason = {
      deleted: "This was already deleted.",
      moved: "The container changed, so this old iterator, pointer or reference isn't valid any more.",
      "out of scope": "This variable is gone, because its block has ended.",
    }[cell.ending];
    throw new CodeError(reason, line);
  }

  /** Marks a spot and everything inside it as gone. */
  endCell(cell: Cell, ending: NonNullable<Cell["ending"]>): void {
    const cells = [cell];
    for (let next = cells.pop(); next; next = cells.pop()) {
      if (next.ending) continue;
      next.ending = ending;
      if (next.value instanceof Sequence) cells.push(...next.value.cells);
      else if (next.value instanceof StructValue) cells.push(...next.value.fields.values());
    }
  }

  /** The values stay, but old pointers and iterators to them stop working. */
  renewCells(sequence: Sequence, start: number): void {
    for (let position = start; position < sequence.cells.length; position += 1) {
      const old = sequence.cells[position];
      const renewed = this.createCell(old.type, old.value, old.origin);
      renewed.bead = old.bead;
      sequence.cells[position] = renewed;
      old.ending = "moved";
    }
  }

  assign(target: Result, source: Result, line: number, origin = source.cell?.bead ?? null): void {
    const { cell } = target;
    if (!cell) throw new CodeError("Only a variable can be on the left of `=`.", line);
    if (target.isConst) throw new CodeError("This is `const`, so it can't change.", line);
    this.checkAlive(cell, line);
    if (source.cell === cell) return;
    this.store(cell, this.convert(source, cell.type, line), origin);
  }

  private store(cell: Cell, value: Value, origin: number | null): void {
    const { value: oldValue } = cell;
    if (oldValue instanceof StructValue && value instanceof StructValue) {
      // Pointers to a field keep working.
      for (const [name, field] of oldValue.fields) {
        const next = value.fields.get(name)!;
        this.store(field, next.value, next.origin);
      }
    } else {
      if (oldValue instanceof Sequence) for (const old of oldValue.cells) this.endCell(old, "moved");
      cell.value = value;
    }
    if (origin !== null) cell.bead = this.program.nextNumber++;
    cell.origin = origin;
    this.markChanged();
  }

  swapCells(left: Cell, right: Cell): void {
    [left.value, right.value] = [right.value, left.value];
    [left.bead, right.bead] = [right.bead, left.bead];
    [left.origin, right.origin] = [right.origin, left.origin];
    this.markChanged();
  }

  // Types and values

  resolveType(type: Type, line: number): Type {
    if (type.kind === "type-of") {
      const variable = this.findVariable(type.name);
      if (!variable) throw new CodeError(`\`${type.name}\` doesn't exist.`, line);
      return variable.cell.type;
    }
    if (type.kind === "struct" && !this.program.structs.has(type.name)) {
      throw new CodeError(`\`struct ${type.name}\` isn't defined yet.`, line);
    }
    if (isSequenceType(type)) {
      const element = this.resolveType(type.element, line);
      const comparator = type.comparator && this.resolveType(type.comparator, line);
      let { length } = type;
      if (length && length.kind !== "number") {
        length = { kind: "number", type: "int", value: this.readCount(this.evaluate(length), line), line };
      }
      const isSame = element === type.element && comparator === type.comparator && length === type.length;
      return isSame ? type : { ...type, element, comparator, length };
    }
    return type;
  }

  readNumber(result: Result, line: number): number | bigint {
    const value = this.read(result, line);
    if (!isNumberKind(result.type.kind)) {
      throw new CodeError(`This needs a number, not \`${describeType(result.type)}\`.`, line);
    }
    return value as number | bigint;
  }

  /** A size, which must not be negative or huge. */
  readCount(result: Result, line: number): number {
    const count = Number(convertNumber(this.readNumber(result, line), "long long", line));
    if (count < 0) throw new CodeError("A size can't be negative.", line);
    this.checkSize(count, line);
    return count;
  }

  isTrue(result: Result, line: number): boolean {
    const value = this.read(result, line);
    if (value instanceof Place && result.type.kind === "pointer") return !isNull(value);
    if (result.type.kind === "nullptr") return false;
    if (!isNumberKind(result.type.kind)) {
      throw new CodeError(`\`${describeType(result.type)}\` isn't true or false.`, line);
    }
    return Number(value) !== 0;
  }

  /** The value of a spot that nobody filled. Undefined means that it has garbage in C++. */
  createDefault(type: Type, isZeroed: boolean, line: number): Value {
    if (isNumberKind(type.kind)) {
      return isZeroed ? convertNumber(0, type.kind, line) : undefined;
    }
    if (type.kind === "pointer") return isZeroed ? new Place(null) : undefined;
    if (type.kind === "array") {
      const sequence = new Sequence(type);
      if (!type.length) throw new CodeError("This array needs a size.", line);
      const length = this.readCount(this.evaluate(type.length), line);
      for (let position = 0; position < length; position += 1) {
        sequence.cells.push(
          this.createCell(type.element, this.createDefault(type.element, isZeroed, line)),
        );
      }
      return sequence;
    }
    if (isSequenceType(type)) return this.createSequence(type);
    if (type.kind === "pair") {
      return this.createPair(
        this.createCell(type.first, this.createDefault(type.first, true, line)),
        this.createCell(type.second, this.createDefault(type.second, true, line)),
      );
    }
    if (type.kind === "struct") return this.constructStruct(type.name, [], isZeroed, line);
    if (type.kind === "order") return new OrderFunction(type.name);
    if (type.kind === "auto") throw new CodeError("`auto` needs a value to know its type.", line);
    if (type.kind === "void") throw new CodeError("A variable can't be `void`.", line);
    return undefined;
  }

  createSequence(type: SequenceType): Sequence {
    const sequence = new Sequence(type);
    const { comparator } = type;
    if (comparator?.kind === "order") sequence.comparator = new OrderFunction(comparator.name);
    else if (comparator?.kind === "struct") sequence.comparator = new StructValue(comparator.name);
    return sequence;
  }

  createPair(first: Cell, second: Cell, name: "pair" | "entry" = "pair"): StructValue {
    const pair = new StructValue(name);
    pair.fields.set("first", first);
    pair.fields.set("second", second);
    return pair;
  }

  /** Copies a value, so changing the copy leaves the original alone. */
  copyValue(value: Value, isMoved = false): Value {
    if (value instanceof Sequence) {
      const copy = new Sequence(value.type);
      copy.comparator = value.comparator;
      if (isMoved && value.type.kind !== "array") {
        copy.cells = value.cells;
        copy.capacity = value.capacity;
        value.cells = [];
        value.capacity = 0;
        this.markChanged();
      } else {
        copy.cells = value.cells.map((cell) => this.copyCell(cell));
        copy.capacity = value.cells.length;
      }
      return copy;
    }
    if (value instanceof StructValue) {
      const copy = new StructValue(value.name === "entry" ? "pair" : value.name);
      for (const [name, field] of value.fields) copy.fields.set(name, this.copyCell(field));
      return copy;
    }
    return value;
  }

  private copyCell(cell: Cell): Cell {
    return this.createCell(cell.type, this.copyValue(cell.value), cell.bead);
  }

  /** Turns a value into another type where C++ does so by itself. */
  convert(source: Result, type: Type, line: number): Value {
    const { type: sourceType } = source;
    if (source.value instanceof ValueList && !source.cell) {
      if (type.kind === "auto") this.getStoredType(type, source, line);
      return this.construct(type, source.value.items, true, line);
    }
    const value =
      source.cell && type.kind === "struct" ? this.readStruct(source.cell, line) : this.read(source, line);
    const copy = () => this.copyValue(value, source.isMoved ?? !source.cell);

    if (type.kind === "auto" || areSameTypes(type, sourceType)) {
      if (type.kind === "array" && value instanceof Sequence) return this.copyValue(value);
      return copy();
    }
    if (isNumberKind(type.kind)) {
      if (isNumberKind(sourceType.kind)) return convertNumber(value as number | bigint, type.kind, line);
      if (type.kind === "bool" && sourceType.kind === "pointer") return isNull(value as Place) ? 0 : 1;
    }
    if (type.kind === "string" && typeof value === "string") return writeText(this, value);
    if (type.kind === "pointer") {
      if (sourceType.kind === "nullptr") return new Place(null);
      if (value instanceof Sequence && sourceType.kind === "array" && areSameTypes(type.to, value.type.element)) {
        return new Place(value.cells[0] ?? null, value);
      }
    }
    if (type.kind === "pair" && value instanceof StructValue && sourceType.kind === "pair") {
      const [first, second] = [...value.fields.values()];
      return this.createPair(
        this.copyToCell({ type: first.type, value: first.value, cell: first }, type.first, line),
        this.copyToCell({ type: second.type, value: second.value, cell: second }, type.second, line),
      );
    }
    if (type.kind === "function" && (value instanceof Closure || value instanceof StructValue)) return value;
    if (type.kind === "struct") {
      const definition = this.program.structs.get(type.name);
      const isAccepted = definition?.constructors.some(({ parameters }) => acceptsCount(parameters, 1));
      if (isAccepted) return this.construct(type, [source], false, line);
    }
    throw new CodeError(
      `This needs \`${describeType(type)}\`, but it gets \`${describeType(sourceType)}\`.`,
      line,
    );
  }

  /** Copying a struct is fine when some of its fields have no value yet. */
  private readStruct(cell: Cell, line: number): Value {
    this.checkAlive(cell, line);
    return cell.value;
  }

  construct(type: Type, args: Result[], isBraced: boolean, line: number): Value {
    const [first] = args;
    if (isNumberKind(type.kind) || type.kind === "pointer" || type.kind === "function") {
      if (args.length === 0) return this.createDefault(type, true, line);
      if (args.length > 1) throw new CodeError(`\`${describeType(type)}\` holds one value.`, line);
      return this.convert(first, type, line);
    }
    if (args.length === 1 && first.value instanceof ValueList && !isBraced) {
      return this.construct(type, first.value.items, true, line);
    }
    if (args.length === 1 && areSameTypes(first.type, type)) return this.convert(first, type, line);
    if (type.kind === "pair") {
      if (args.length === 0) return this.createDefault(type, true, line);
      if (args.length !== 2) throw new CodeError("A `pair` holds exactly two values.", line);
      return this.createPair(
        this.copyToCell(first, type.first, line),
        this.copyToCell(args[1], type.second, line),
      );
    }
    if (type.kind === "struct") return this.constructStruct(type.name, args, true, line, isBraced);
    if (type.kind === "order") return new OrderFunction(type.name);
    if (isSequenceType(type)) return this.constructSequence(type, args, isBraced, line);
    throw new CodeError(`\`${describeType(type)}\` can't be created like this.`, line);
  }

  private constructSequence(type: SequenceType, args: Result[], isBraced: boolean, line: number): Sequence {
    const { kind, element } = type;
    const sequence = this.createSequence(type);
    const [first, second] = args;
    const isRange =
      args.length === 2 && areSameTypes(first.type, second.type) &&
      (first.type.kind === "iterator" || (first.type.kind === "pointer" && element.kind !== "pointer"));

    if (kind === "array") {
      const isText = args.length === 1 && typeof first.value === "string";
      if (isText) throw new CodeError("Use `string` for text.", line);
      const length = type.length ? this.readCount(this.evaluate(type.length), line) : args.length;
      if (args.length > length) throw new CodeError(`This array only has room for ${length}.`, line);
      sequence.cells = args.map((item) => this.copyToCell(item, element, line));
      while (sequence.cells.length < length) {
        sequence.cells.push(this.createCell(element, this.createDefault(element, true, line)));
      }
      return sequence;
    }
    if (kind === "stack" || kind === "queue") {
      if (args.length > 0) throw new CodeError(`A \`${kind}\` starts empty. Use \`push\`.`, line);
      return sequence;
    }
    if (isRange) {
      for (const cell of this.getRange(first, second, line)) {
        this.addTo(sequence, { type: cell.type, value: cell.value, cell }, line);
      }
    } else if (kind === "priority_queue") {
      const container = args.find((arg) => arg.type.kind === "vector");
      const comparator = args.find((arg) => arg !== container);
      if (comparator) sequence.comparator = this.read(comparator, line);
      const items = container ? (this.read(container, line) as Sequence).cells : [];
      for (const cell of items) this.addTo(sequence, { type: cell.type, value: cell.value, cell }, line);
    } else if (isBraced) {
      if (kind === "string" && args.length === 1 && typeof first.value === "string") {
        return writeText(this, first.value);
      }
      for (const item of args) this.addTo(sequence, item, line);
    } else if (isKeyed(kind)) {
      if (args.length > 1) throw new CodeError(`A \`${kind}\` can't be created like this.`, line);
      if (first) sequence.comparator = this.read(first, line);
    } else if (kind === "string") {
      if (args.length === 1) return this.convert(first, type, line) as Sequence;
      if (args.length === 2) {
        const count = this.readCount(first, line);
        for (let index = 0; index < count; index += 1) this.addTo(sequence, second, line);
      }
    } else if (args.length > 0) {
      if (args.length > 2) {
        throw new CodeError("Too many values between `(` and `)`. Did you mean `{` and `}`?", line);
      }
      const count = this.readCount(first, line);
      for (let index = 0; index < count; index += 1) {
        const value = second
          ? this.convert({ ...second, isMoved: false }, element, line)
          : this.createDefault(element, true, line);
        sequence.cells.push(this.createCell(element, value));
      }
    }
    if (type.comparator?.kind === "function" && sequence.comparator === undefined) {
      throw new CodeError("This container needs its comparator between `(` and `)`.", line);
    }
    sequence.capacity = sequence.cells.length;
    return sequence;
  }

  /** Puts one more value into a container, wherever that container wants it. */
  addTo(sequence: Sequence, item: Result, line: number): void {
    const { kind } = sequence.type;
    if (isKeyed(kind)) callMethod(this, { type: sequence.type, value: sequence }, "insert", [item], line);
    else if (kind === "priority_queue") callMethod(this, { type: sequence.type, value: sequence }, "push", [item], line);
    else sequence.cells.push(this.copyToCell(item, sequence.type.element, line));
    this.checkSize(sequence.cells.length, line);
  }

  private constructStruct(
    name: string,
    args: Result[],
    isZeroed: boolean,
    line: number,
    isBraced = false,
  ): StructValue {
    const definition = this.program.structs.get(name);
    if (!definition) throw new CodeError(`\`struct ${name}\` isn't defined yet.`, line);
    const value = new StructValue(name);
    const constructor = definition.constructors.length > 0
      ? pickFunction(definition.constructors, args)
      : undefined;
    if (definition.constructors.length > 0 && !constructor) {
      throw new CodeError(`\`${name}\` has no constructor for ${countValues(args.length)}.`, line);
    }
    if (!constructor && args.length > 0 && !isBraced) {
      throw new CodeError(
        `\`${name}\` has no constructor. Use \`${name}{…}\`, or write a constructor.`,
        line,
      );
    }
    if (!constructor && args.length > definition.fields.length) {
      throw new CodeError(`\`${name}\` only has ${definition.fields.length} fields.`, line);
    }

    definition.fields.forEach((field, position) => {
      const type = this.resolveType(field.type, line);
      if (!constructor && position < args.length) {
        value.fields.set(field.name, this.copyToCell(args[position], type, line));
      } else if (constructor?.fieldValues?.some((given) => given.name === field.name)) {
        // The constructor fills it below, but the fields keep their order.
        value.fields.set(field.name, this.createCell(type, undefined));
      } else {
        value.fields.set(field.name, this.createFromDeclarator(field, type, isZeroed && !constructor, line));
      }
    });
    if (constructor) {
      const self = this.createCell({ kind: "struct", name }, value);
      this.runQuietly(() => this.callFunction(constructor, args, line, { self }));
    }
    return value;
  }

  private createFromDeclarator(declarator: Declarator, type: Type, isZeroed: boolean, line: number): Cell {
    const { initial } = declarator;
    if (!initial) return this.createCell(type, this.createDefault(type, isZeroed, line));
    if (initial.kind === "copy") return this.copyToCell(this.evaluate(initial.value), type, line);
    if (type.kind === "auto") return this.copyToCell(this.evaluate(initial.args[0]), type, line);
    const args = initial.args.map((arg) => this.evaluate(arg));
    const origin = args.length === 1 ? (args[0].cell?.bead ?? null) : null;
    return this.createCell(type, this.construct(type, args, initial.isBraced, line), origin);
  }

  // Places

  /** The position in its container. The end comes after the last one. */
  getPosition(place: Result, line: number): { sequence: Sequence; position: number } {
    const { cell, sequence } = this.read(place, line) as Place;
    if (cell) this.checkAlive(cell, line);
    if (!sequence) throw new CodeError("This pointer doesn't point into an array.", line);
    const isReversed = place.type.kind === "iterator" && place.type.isReversed;
    const index = cell ? sequence.cells.indexOf(cell) : isReversed ? -1 : sequence.cells.length;
    if (cell && index === -1) {
      throw new CodeError("This iterator points to something that was removed.", line);
    }
    return { sequence, position: isReversed ? sequence.cells.length - 1 - index : index };
  }

  createPlace(sequence: Sequence, position: number, type: Type, line: number): Result {
    if (position < 0 || position > sequence.cells.length) {
      throw new CodeError("This goes past the end of the container.", line);
    }
    const isReversed = type.kind === "iterator" && type.isReversed;
    const cells = sequence.cells;
    const cell = isReversed ? cells[cells.length - 1 - position] : cells[position];
    return { type, value: new Place(cell ?? null, sequence) };
  }

  movePlace(place: Result, distance: number, line: number): Result {
    const { sequence, position } = this.getPosition(place, line);
    return this.createPlace(sequence, position + distance, place.type, line);
  }

  /** The spots between two iterators, in their order. */
  getRange(start: Result, end: Result, line: number): Cell[] {
    const isPlace = ({ type }: Result) => type.kind === "iterator" || type.kind === "pointer" || type.kind === "array";
    if (!isPlace(start) || !isPlace(end)) {
      throw new CodeError("This needs two iterators, like `nums.begin(), nums.end()`.", line);
    }
    const from = this.getPosition(this.decay(start, line), line);
    const to = this.getPosition(this.decay(end, line), line);
    if (from.sequence !== to.sequence) {
      throw new CodeError("The two iterators belong to different containers.", line);
    }
    if (from.position > to.position) throw new CodeError("The start comes after the end.", line);
    const isReversed = start.type.kind === "iterator" && start.type.isReversed;
    const cells = isReversed ? from.sequence.cells.toReversed() : from.sequence.cells;
    return cells.slice(from.position, to.position);
  }

  /** An array acts like a pointer to its first element. */
  decay(result: Result, line: number): Result {
    if (result.type.kind !== "array") return result;
    const type: Type = { kind: "pointer", to: result.type.element };
    return { type, value: this.convert(result, type, line) };
  }

  /** What `*pointer` gives. */
  follow(result: Result, line: number): Result {
    const place = this.read(this.decay(result, line), line);
    if (!(place instanceof Place)) {
      throw new CodeError(`\`${describeType(result.type)}\` doesn't point to anything.`, line);
    }
    if (isNull(place)) throw new CodeError("This follows `nullptr`, which crashes a real program.", line);
    if (!place.cell) throw new CodeError("This reads the end, where there is no value.", line);
    this.checkAlive(place.cell, line);
    const kind = place.sequence?.type.kind;
    return {
      ...toResult(place.cell),
      isConst: kind === "set" || kind === "multiset" || kind === "unordered_set",
    };
  }

  // Calling

  callValue(callee: Value, args: Result[], line: number): Result {
    if (callee instanceof Closure) {
      return this.callFunction(callee.definition, args, line, { scopes: callee.scopes });
    }
    if (callee instanceof OrderFunction) {
      const order = compareValues(this, args[0], args[1], line);
      return { type: BOOL, value: (callee.name === "less" ? order < 0 : order > 0) ? 1 : 0 };
    }
    if (callee instanceof StructValue) {
      const methods = this.program.structs.get(callee.name)?.methods ?? [];
      const method = pickFunction(methods.filter(({ name }) => name === "operator()"), args);
      if (method) {
        const self = this.createCell({ kind: "struct", name: callee.name }, callee);
        return this.callFunction(method, args, line, { self });
      }
    }
    throw new CodeError("This can't be called like a function.", line);
  }

  callFunction(
    definition: FunctionDefinition,
    args: Result[],
    line: number,
    { scopes = [], self = null }: { scopes?: Scope[]; self?: Cell | null } = {},
  ): Result {
    if (this.frames.length > DEPTH_LIMIT) {
      throw new CodeError("Too many calls are open. Does this recursion ever stop?", line);
    }
    const { parameters, result: resultType, name } = definition;
    const least = parameters.filter(({ defaultValue }) => !defaultValue).length;
    if (args.length < least || args.length > parameters.length) {
      throw new CodeError(`\`${name}\` needs ${countValues(least)}, not ${args.length}.`, line);
    }

    const scope: Scope = new Map();
    parameters.forEach((parameter, position) => {
      const argument = args[position] ?? this.evaluate(parameter.defaultValue!);
      scope.set(parameter.name || `(${position})`, this.bindParameter(parameter, argument, line));
    });
    this.frames.push({ name, source: definition.source, scopes: [...scopes, scope], self, left: [], indexNames: new Map() });
    for (const { name: fieldName, args: fieldArgs } of definition.fieldValues ?? []) {
      const field = (self!.value as StructValue).fields.get(fieldName);
      if (!field) throw new CodeError(`\`${name}\` has no field \`${fieldName}\`.`, definition.line);
      const values = fieldArgs.map((arg) => this.evaluate(arg));
      field.value = this.construct(field.type, values, false, definition.line);
    }
    this.record("call", definition.line);

    this.returned = RESULT_VOID;
    const ending = this.execute(definition.body);
    let returned = this.returned;
    this.returned = RESULT_VOID;
    const isVoid = resultType?.kind === "void" || (resultType === null && ending !== "return");
    if (ending !== "return" && !isVoid && name !== "main") {
      throw new CodeError(
        `\`${name}\` reached its end without \`return\`.`,
        definition.body.kind === "block" ? definition.body.endLine : definition.line,
      );
    }
    if (returned !== RESULT_VOID && resultType && !definition.returnsReference) {
      const type = this.resolveType(resultType, line);
      const value = this.convert(returned, type, line);
      returned = { type: type.kind === "auto" ? returned.type : type, value };
    } else if (returned !== RESULT_VOID && !definition.returnsReference) {
      returned = { type: returned.type, value: this.convert(returned, returned.type, line) };
    }
    const { left } = this.frames.pop()!;
    for (const ended of [...left, scope]) this.endScope(ended);
    return returned;
  }

  private bindParameter(
    { type: declaredType, isReference, isConst, name }: FunctionDefinition["parameters"][number],
    argument: Result,
    line: number,
  ): Variable {
    const type = this.resolveType(declaredType, line);
    if (isReference) {
      const isSame = type.kind === "auto" || areSameTypes(type, argument.type);
      if (argument.cell && isSame) {
        if (argument.isConst && !isConst) {
          throw new CodeError(`\`${name}\` could change this \`const\` value. Add \`const\` to the parameter.`, line);
        }
        this.checkAlive(argument.cell, line);
        return new Variable(argument.cell, isConst, true);
      }
      if (!isConst) {
        throw new CodeError(
          isSame
            ? `\`${name}\` is a reference, so it needs a variable instead of a plain value.`
            : `\`${name}\` needs \`${describeType(type)}\`, but it gets \`${describeType(argument.type)}\`.`,
          line,
        );
      }
    }
    return new Variable(this.copyToCell(argument, type, line), isConst, false);
  }

  private endScope(scope: Scope): void {
    for (const { cell, isReference } of scope.values()) {
      if (!isReference) this.endCell(cell, "out of scope");
    }
  }

  // Statements

  /** Runs code that isn't inside a function. */
  executeAll(statements: Statement[]): void {
    for (const statement of statements) {
      const ending = this.execute(statement);
      if (ending) throw new CodeError(`\`${ending}\` only works inside a ${ending === "return" ? "function" : "loop"}.`, statement.line);
    }
  }

  private execute(statement: Statement): Ending {
    const { line } = statement;
    this.countStep(line);
    switch (statement.kind) {
      case "empty":
      case "announce":
        return undefined;
      case "block":
        return this.withScope(() => {
          for (const inner of statement.statements) {
            const ending = this.execute(inner);
            if (ending) return ending;
          }
          return undefined;
        });
      case "expression":
        this.evaluate(statement.expression);
        this.recordChange(line);
        return undefined;
      case "declare":
        for (const declarator of statement.declarators) this.declare(declarator, line);
        this.recordChange(line);
        return undefined;
      case "unpack":
        this.unpack(statement, line);
        this.recordChange(line);
        return undefined;
      case "if": {
        const isTrue = this.checkCondition(statement.condition);
        if (isTrue) return this.withScope(() => this.execute(statement.whenTrue));
        return statement.whenFalse && this.withScope(() => this.execute(statement.whenFalse!));
      }
      case "while":
        while (this.checkCondition(statement.condition)) {
          const ending = this.withScope(() => this.execute(statement.body));
          if (ending === "break") break;
          if (ending === "return") return ending;
        }
        return undefined;
      case "do":
        do {
          const ending = this.withScope(() => this.execute(statement.body));
          if (ending === "break") break;
          if (ending === "return") return ending;
        } while (this.checkCondition(statement.condition));
        return undefined;
      case "for":
        return this.withScope(() => {
          this.execute(statement.start);
          while (!statement.condition || this.checkCondition(statement.condition)) {
            this.countStep(line);
            const ending = this.withScope(() => this.execute(statement.body));
            if (ending === "break") break;
            if (ending === "return") return ending;
            if (statement.step) this.evaluate(statement.step);
            this.recordChange(line);
          }
          return undefined;
        });
      case "for-each":
        return this.executeForEach(statement);
      case "switch":
        return this.executeSwitch(statement);
      case "return": {
        this.returned = RESULT_VOID;
        if (statement.value) {
          const { value } = statement;
          const returned = this.evaluate(value);
          // A local variable is about to disappear, so its value moves out.
          const variable = value.kind === "name" ? this.findLocal(value.name) : undefined;
          if (!(returned.value instanceof ValueList)) this.read(returned, line);
          this.returned = variable && !variable.isReference ? { ...returned, isMoved: true } : returned;
          this.recordReturn(line);
        } else this.recordChange(line);
        return "return";
      }
      case "break":
      case "continue":
        return statement.kind;
      case "delete":
        this.deletePlace(this.evaluate(statement.target), statement.isArray, line);
        this.recordChange(line);
        return undefined;
      case "function": {
        const { definition } = statement;
        const others = (this.program.functions.get(definition.name) ?? []).filter(
          (other) => !hasSameParameters(other, definition),
        );
        this.program.functions.set(definition.name, [...others, definition]);
        return undefined;
      }
      case "struct":
        this.defineStruct(statement.definition);
        return undefined;
    }
  }

  private recordReturn(line: number): void {
    if (this.frames.length > 1) this.record("return", line);
  }

  private defineStruct(definition: StructDefinition): void {
    this.program.structs.set(definition.name, definition);
  }

  private checkCondition(condition: Expression): boolean {
    this.countStep(condition.line);
    const isTrue = this.isTrue(this.evaluate(condition), condition.line);
    this.recordLook(condition.line);
    return isTrue;
  }

  private withScope(work: () => Ending): Ending {
    const { scopes, left } = this.frame;
    const scope: Scope = new Map();
    scopes.push(scope);
    const ending = work();
    scopes.pop();
    if (ending === "return") left.push(scope);
    else this.endScope(scope);
    return ending;
  }

  private addVariable(name: string, variable: Variable, line: number): void {
    const { scopes } = this.frame;
    const scope = scopes[scopes.length - 1];
    if (scope.has(name)) {
      throw new CodeError(
        `\`${name}\` already exists. To change it, leave the type out: \`${name} = …;\``,
        line,
      );
    }
    scope.set(name, variable);
    this.markChanged();
  }

  private declare(declarator: Declarator, line: number): void {
    const { name, isConst, isReference, initial } = declarator;
    const type = this.resolveType(declarator.type, line);
    if (!isReference) {
      const isGlobal = this.areGlobalsZero && this.frames.length === 1 && this.frame.scopes.length === 1;
      const cell = this.createFromDeclarator(declarator, type, isGlobal, line);
      this.addVariable(name, new Variable(cell, isConst, false), line);
      return;
    }
    const source = initial?.kind === "copy" ? initial.value : initial?.args[0];
    if (!source) throw new CodeError(`The reference \`${name}\` needs something to refer to.`, line);
    const variable = this.bindParameter({ name, type, isConst, isReference }, this.evaluate(source), line);
    this.addVariable(name, variable, line);
  }

  private unpack(statement: Extract<Statement, { kind: "unpack" }>, line: number): void {
    const { names, isReference, isConst, value } = statement;
    const source = this.evaluate(value);
    const holder = isReference && source.cell ? source.cell : this.copyToCell(source, { kind: "auto" }, line);
    this.addUnpacked(names, holder, isConst || Boolean(source.isConst && isReference), isReference, line);
  }

  private addUnpacked(names: string[], holder: Cell, isConst: boolean, isReference: boolean, line: number): void {
    const { value } = holder;
    const cells =
      value instanceof StructValue
        ? [...value.fields.values()]
        : value instanceof Sequence && value.type.kind === "array"
          ? value.cells
          : null;
    if (!cells) throw new CodeError("Only a `pair`, a `struct` or an array can be split into names.", line);
    if (cells.length !== names.length) {
      throw new CodeError(`This has ${cells.length} parts, but there are ${names.length} names.`, line);
    }
    names.forEach((name, position) => {
      this.addVariable(name, new Variable(cells[position], isConst, isReference), line);
    });
  }

  private executeForEach(statement: Extract<Statement, { kind: "for-each" }>): Ending {
    const { names, isSingle, isReference, isConst, range, body, line } = statement;
    const source = this.evaluate(range);
    let cells: Cell[];
    let sequence: Sequence | null = null;
    if (source.value instanceof ValueList && !source.cell) {
      cells = source.value.items.map((item) => this.copyToCell(item, { kind: "auto" }, line));
    } else {
      const value = this.read(source, line);
      const canLoop = value instanceof Sequence && !["stack", "queue", "priority_queue"].includes(value.type.kind);
      if (!canLoop) {
        throw new CodeError(`A loop can't go through \`${describeType(source.type)}\`.`, line);
      }
      sequence = value;
      cells = [...value.cells];
    }
    const type = this.resolveType(statement.type, line);
    const isFixed = source.isConst || sequence?.type.kind.includes("set");

    for (const cell of cells) {
      this.countStep(line);
      this.checkAlive(cell, line);
      if (sequence && isIndexed(sequence.type.kind) && sequence.cells.length !== cells.length) {
        throw new CodeError("The container changed its size while the loop went through it.", line);
      }
      const ending = this.withScope(() => {
        const item: Result = { ...toResult(cell), isConst: isFixed };
        if (isSingle) {
          const variable = this.bindParameter({ name: names[0], type, isConst, isReference }, item, line);
          this.addVariable(names[0], variable, line);
        } else {
          const holder = isReference ? cell : this.copyToCell(item, { kind: "auto" }, line);
          this.addUnpacked(names, holder, isConst, isReference, line);
        }
        this.looked.add(cell.bead);
        this.recordChange(line);
        return this.withScope(() => this.execute(body));
      });
      if (ending === "break") break;
      if (ending === "return") return ending;
    }
    return undefined;
  }

  private executeSwitch({ value, cases, line }: Extract<Statement, { kind: "switch" }>): Ending {
    const wanted = Number(this.readNumber(this.evaluate(value), line));
    this.recordLook(line);
    const match = cases.findIndex(
      (option) => option.value && Number(this.readNumber(this.evaluate(option.value), option.value.line)) === wanted,
    );
    const start = match === -1 ? cases.findIndex((option) => option.value === null) : match;
    if (start === -1) return undefined;
    const ending = this.withScope(() => {
      for (const { statements } of cases.slice(start)) {
        for (const statement of statements) {
          const inner = this.execute(statement);
          if (inner) return inner;
        }
      }
      return undefined;
    });
    return ending === "break" ? undefined : ending;
  }

  private deletePlace(target: Result, isArray: boolean, line: number): void {
    const place = this.read(target, line);
    if (target.type.kind !== "pointer" || !(place instanceof Place)) {
      throw new CodeError("`delete` needs a pointer.", line);
    }
    if (isNull(place)) return;
    const { heap } = this.program;
    const cell = place.sequence ? heap.find(({ value }) => value === place.sequence) : place.cell!;
    if (place.cell) this.checkAlive(place.cell, line);
    if (!cell || !heap.includes(cell)) {
      throw new CodeError("Only something that was created with `new` can be deleted.", line);
    }
    if (isArray !== (place.sequence !== null)) {
      throw new CodeError(isArray ? "Use `delete` without `[]` for one object." : "Use `delete[]` for an array.", line);
    }
    this.program.heap = heap.filter((other) => other !== cell);
    this.endCell(cell, "deleted");
    this.markChanged();
  }

  // Names

  private findLocal(name: string): Variable | undefined {
    if (this.frames.length === 1) return undefined;
    const { scopes } = this.frame;
    return scopes.findLast((scope) => scope.has(name))?.get(name);
  }

  findVariable(name: string): Variable | undefined {
    const { scopes, self } = this.frame;
    const local = scopes.findLast((scope) => scope.has(name))?.get(name);
    if (local) return local;
    const field = self?.value instanceof StructValue ? self.value.fields.get(name) : undefined;
    if (field) return new Variable(field, false, true);
    return this.program.globals.get(name);
  }

  // Expressions

  evaluate(expression: Expression): Result {
    const { line } = expression;
    this.countStep(line);
    switch (expression.kind) {
      case "number":
        return { type: { kind: expression.type }, value: expression.value };
      case "text":
        return { type: { kind: "literal" }, value: expression.value };
      case "nullptr":
        return { type: { kind: "nullptr" }, value: new Place(null) };
      case "this": {
        const { self } = this.frame;
        if (!self) throw new CodeError("`this` only works inside a `struct`.", line);
        return { type: { kind: "pointer", to: self.type }, value: new Place(self) };
      }
      case "name":
        return this.evaluateName(expression.name, line);
      case "values":
        return {
          type: { kind: "list-of-values" },
          value: new ValueList(expression.items.map((item) => this.evaluate(item))),
        };
      case "unary":
        return this.evaluateUnary(expression.operator, expression.operand, line);
      case "step":
        return this.evaluateStep(expression, line);
      case "binary":
        return this.evaluateBinary(expression, line);
      case "assign":
        return this.evaluateAssignment(expression, line);
      case "choice": {
        const isTrue = this.isTrue(this.evaluate(expression.condition), line);
        const chosen = this.evaluate(isTrue ? expression.whenTrue : expression.whenFalse);
        return this.matchBranches(chosen, isTrue ? expression.whenFalse : expression.whenTrue, line);
      }
      case "index":
        return this.evaluateIndex(expression, line);
      case "member":
        return this.evaluateMember(expression, line);
      case "call":
        return this.evaluateCall(expression, line);
      case "construct": {
        const type = this.resolveType(expression.type, line);
        const args = expression.args.map((arg) => this.evaluate(arg));
        return { type, value: this.construct(type, args, expression.isBraced, line) };
      }
      case "cast": {
        const type = this.resolveType(expression.type, line);
        const source = this.evaluate(expression.value);
        return { type, value: this.convert(source, type, line) };
      }
      case "new":
        return this.evaluateNew(expression, line);
      case "lambda":
        return this.evaluateLambda(expression, line);
    }
  }

  /** `flag ? 1 : 2.5` is a `double` whichever side is chosen. */
  private matchBranches(chosen: Result, other: Expression, line: number): Result {
    if (!isNumberKind(chosen.type.kind) || other.kind !== "number" || other.type === chosen.type.kind) {
      return chosen;
    }
    const value = this.readNumber(chosen, line);
    const { kind } = calculate("+", { kind: chosen.type.kind, value: 0 }, { kind: other.type, value: 0 }, line);
    return { type: { kind }, value: convertNumber(value, kind, line) };
  }

  private evaluateName(name: string, line: number): Result {
    const variable = this.findVariable(name);
    if (variable) {
      const { cell, isConst, isReference } = variable;
      return { type: cell.type, value: cell.value, cell, isConst, isElement: isReference };
    }
    if (name === "INT_MAX") return { type: { kind: "int" }, value: 2147483647 };
    if (name === "INT_MIN") return { type: { kind: "int" }, value: -2147483648 };
    if (name === "LLONG_MAX") return { type: { kind: "long long" }, value: 2n ** 63n - 1n };
    if (name === "LLONG_MIN") return { type: { kind: "long long" }, value: -(2n ** 63n) };
    const [definition] = this.program.functions.get(name) ?? [];
    if (definition) {
      const type: Type = {
        kind: "function",
        parameters: definition.parameters.map((parameter) => parameter.type),
        result: definition.result ?? VOID,
      };
      return { type, value: new Closure(definition, []) };
    }
    throw new CodeError(`\`${name}\` doesn't exist. Check the spelling, or create it first.`, line);
  }

  private evaluateUnary(operator: string, operand: Expression, line: number): Result {
    const result = this.evaluate(operand);
    if (operator === "*") return this.follow(result, line);
    if (operator === "&") {
      if (!result.cell) throw new CodeError("Only a variable has an address.", line);
      return { type: { kind: "pointer", to: result.type }, value: new Place(result.cell, this.findArrayOf(result.cell)) };
    }
    if (operator === "!") return { type: BOOL, value: this.isTrue(result, line) ? 0 : 1 };
    const value = this.readNumber(result, line);
    const number = { kind: result.type.kind as "int", value };
    if (operator === "+") return { type: result.type, value };
    const outcome = operator === "-" ? negate(number, line) : invertBits(number, line);
    return { type: { kind: outcome.kind }, value: outcome.value };
  }

  /** `&nums[2]` can move to its neighbours, so the pointer has to know the container. */
  private findArrayOf(cell: Cell): Sequence | null {
    return this.lastIndexed?.cell === cell ? this.lastIndexed.sequence : null;
  }
  private lastIndexed: { cell: Cell; sequence: Sequence } | null = null;

  private evaluateStep(
    { operator, isPrefix, operand }: Extract<Expression, { kind: "step" }>,
    line: number,
  ): Result {
    const target = this.evaluate(operand);
    const distance = operator === "++" ? 1 : -1;
    const value = this.read(target, line);
    if (target.isConst) throw new CodeError("This is `const`, so it can't change.", line);
    if (!target.cell) throw new CodeError(`\`${operator}\` needs a variable.`, line);
    let next: Value;
    if (value instanceof Place) next = this.movePlace(target, distance, line).value;
    else {
      const number = { kind: target.type.kind as "int", value: this.readNumber(target, line) };
      const sum = calculate("+", number, { kind: "int", value: distance }, line);
      next = convertNumber(sum.value, number.kind, line);
    }
    this.store(target.cell, next, null);
    return isPrefix ? { ...target, value: next } : { type: target.type, value };
  }

  private evaluateBinary(
    expression: Extract<Expression, { kind: "binary" }>,
    line: number,
  ): Result {
    const { operator, left, right } = expression;
    if (operator === "<<" && isPrinting(expression)) return this.print(expression, line);
    if (operator === "&&" || operator === "||") {
      const isLeftTrue = this.isTrue(this.evaluate(left), line);
      const isDecided = operator === "&&" ? !isLeftTrue : isLeftTrue;
      const isTrue = isDecided ? isLeftTrue : this.isTrue(this.evaluate(right), line);
      return { type: BOOL, value: isTrue ? 1 : 0 };
    }
    const leftResult = this.evaluate(left);
    if (operator === ",") return this.evaluate(right);
    // The right side can change the variable on the left, as in `count + next()`.
    const leftNow = isNumberKind(leftResult.type.kind)
      ? { ...leftResult, value: this.read(leftResult, line), cell: undefined }
      : leftResult;
    return this.combine(operator, leftNow, this.evaluate(right), line);
  }

  combine(operator: string, left: Result, right: Result, line: number): Result {
    if (isNumberKind(left.type.kind) && isNumberKind(right.type.kind)) {
      const { kind, value } = calculate(
        operator,
        { kind: left.type.kind, value: this.readNumber(left, line) },
        { kind: right.type.kind, value: this.readNumber(right, line) },
        line,
      );
      return { type: { kind }, value };
    }
    if (["==", "!=", "<", ">", "<=", ">="].includes(operator)) {
      const isTrue = this.compare(operator, left, right, line);
      return { type: BOOL, value: isTrue ? 1 : 0 };
    }
    const isPlace = ({ type }: Result) => ["pointer", "iterator", "array"].includes(type.kind);
    if (isPlace(left) || (isPlace(right) && operator === "+")) {
      return this.combinePlaces(operator, left, right, line);
    }
    if (operator === "+" && (left.type.kind === "string" || right.type.kind === "string")) {
      return { type: TEXT, value: joinTexts(this, left, right, line) };
    }
    if (left.type.kind === "literal" && operator === "+") {
      throw new CodeError("Two texts in quotes can't be added. Make one a `string` first.", line);
    }
    throw new CodeError(
      `\`${operator}\` doesn't work between \`${describeType(left.type)}\` and \`${describeType(right.type)}\`.`,
      line,
    );
  }

  private compare(operator: string, left: Result, right: Result, line: number): boolean {
    if (operator === "==" || operator === "!=") {
      return (compareValues(this, left, right, line, true) === 0) === (operator === "==");
    }
    const order = compareValues(this, left, right, line);
    if (operator === "<") return order < 0;
    if (operator === ">") return order > 0;
    return operator === "<=" ? order <= 0 : order >= 0;
  }

  private combinePlaces(operator: string, left: Result, right: Result, line: number): Result {
    const [place, other] = isNumberKind(left.type.kind) ? [right, left] : [left, right];
    const decayed = this.decay(place, line);
    if (decayed.type.kind === "iterator" && !isIndexed(decayed.type.container.kind)) {
      throw new CodeError("This iterator only moves one step at a time. Use `++`, or `next(it, 3)`.", line);
    }
    if (isNumberKind(other.type.kind)) {
      const distance = Number(this.readNumber(other, line));
      if (operator === "+") return this.movePlace(decayed, distance, line);
      if (operator === "-") return this.movePlace(decayed, -distance, line);
    } else if (operator === "-") {
      const from = this.getPosition(this.decay(other, line), line);
      const to = this.getPosition(decayed, line);
      if (from.sequence !== to.sequence) {
        throw new CodeError("The two iterators belong to different containers.", line);
      }
      return { type: { kind: "long long" }, value: BigInt(to.position - from.position) };
    }
    throw new CodeError(`\`${operator}\` doesn't work here.`, line);
  }

  private evaluateAssignment(
    { operator, target, value }: Extract<Expression, { kind: "assign" }>,
    line: number,
  ): Result {
    // C++ works out the right side first.
    const source = this.evaluate(value);
    const origin = source.cell?.bead ?? null;
    // The number counts from before the left side is worked out, as in `nums[count++] = count`.
    const fixedSource = isNumberKind(source.type.kind)
      ? { type: source.type, value: this.read(source, line) }
      : source;
    const result = this.evaluate(target);
    if (operator === "=") {
      this.assign(result, fixedSource, line, origin);
      return result;
    }
    if (result.type.kind === "string" && operator === "+=") {
      if (result.isConst) throw new CodeError("This is `const`, so it can't change.", line);
      return callMethod(this, result, "append", [source], line);
    }
    this.assign(result, this.combine(operator.slice(0, -1), result, fixedSource, line), line);
    return result;
  }

  private evaluateIndex({ target, index }: Extract<Expression, { kind: "index" }>, line: number): Result {
    const container = this.evaluate(target);
    const position = this.evaluate(index);
    const value = this.read(container, line);
    if (container.type.kind === "pointer") return this.follow(this.combinePlaces("+", container, position, line), line);
    if (container.type.kind === "iterator") return this.follow(this.combinePlaces("+", container, position, line), line);
    if (!(value instanceof Sequence)) {
      throw new CodeError(`\`[ ]\` doesn't work on \`${describeType(container.type)}\`.`, line);
    }
    const { kind } = value.type;
    if (kind === "map" || kind === "unordered_map") return getByKey(this, value, container, position, line);
    if (!isIndexed(kind)) throw new CodeError(`A \`${kind}\` has no \`[ ]\`.`, line);
    if (container.cell) this.rememberIndex(container.cell.address, index);
    return this.getElement(value, container, position, line);
  }

  /** The `j` of `nums[j + 1]` says where the code is looking, so the screen can point there. */
  private rememberIndex(address: number, index: Expression): void {
    const { indexNames } = this.frame;
    const names = indexNames.get(address) ?? [];
    const visit = (expression: Expression) => {
      if (expression.kind === "name" && !names.includes(expression.name)) names.push(expression.name);
      if (expression.kind === "step") visit(expression.operand);
      if (expression.kind === "binary") {
        visit(expression.left);
        visit(expression.right);
      }
    };
    visit(index);
    indexNames.set(address, names);
  }

  getElement(sequence: Sequence, container: Result, position: Result, line: number): Result {
    const index = this.readNumber(position, line);
    if (!["int", "unsigned", "long long", "size_t", "char", "bool"].includes(position.type.kind)) {
      throw new CodeError("An index has to be a whole number.", line);
    }
    const cell = sequence.cells[Number(index)];
    if (!cell) {
      const count = sequence.cells.length;
      const range = count === 0 ? "It is empty." : count === 1 ? "Its only index is 0." : `Its indexes go from 0 to ${count - 1}.`;
      const shown = index > 2n ** 63n ? "far below 0" : String(index);
      throw new CodeError(`Index ${shown} is outside of this ${sequence.type.kind}. ${range}`, line);
    }
    this.lastIndexed = { cell, sequence };
    return { ...toResult(cell), isConst: container.isConst };
  }

  private evaluateMember(
    { target, name, isArrow }: Extract<Expression, { kind: "member" }>,
    line: number,
  ): Result {
    const holder = this.evaluateHolder(target, isArrow, line);
    const value = holder.cell ? this.readStruct(holder.cell, line) : holder.value;
    if (value instanceof StructValue) {
      const field = value.fields.get(name);
      if (field) {
        const isKey = value.name === "entry" && name === "first";
        return { ...toResult(field), isConst: holder.isConst || isKey };
      }
      throw new CodeError(`\`${describeType(holder.type)}\` has no \`${name}\`.`, line);
    }
    if (value instanceof Sequence) throw new CodeError(`Write \`${name}()\` with brackets to call it.`, line);
    throw new CodeError(`\`${describeType(holder.type)}\` has no \`${name}\`.`, line);
  }

  private evaluateHolder(target: Expression, isArrow: boolean, line: number): Result {
    const result = this.evaluate(target);
    if (isArrow) {
      if (result.type.kind !== "pointer" && result.type.kind !== "iterator") {
        throw new CodeError("`->` needs a pointer. Use `.` here.", line);
      }
      return this.follow(result, line);
    }
    if (result.type.kind === "pointer") throw new CodeError("This is a pointer. Use `->` instead of `.`.", line);
    return result;
  }

  private evaluateCall({ callee, args }: Extract<Expression, { kind: "call" }>, line: number): Result {
    if (callee.kind === "member") {
      const holder = this.evaluateHolder(callee.target, callee.isArrow, line);
      const values = args.map((arg) => this.evaluate(arg));
      const value = holder.cell ? this.readStruct(holder.cell, line) : holder.value;
      if (value instanceof Sequence) return callMethod(this, holder, callee.name, values, line);
      if (value instanceof StructValue) {
        const field = value.fields.get(callee.name);
        if (field) return this.callValue(this.read(toResult(field), line), values, line);
        const methods = this.program.structs.get(value.name)?.methods ?? [];
        const method = pickFunction(methods.filter(({ name }) => name === callee.name), values);
        if (method) {
          return this.callFunction(method, values, line, { self: holder.cell ?? this.createCell(holder.type, value) });
        }
      }
      throw new CodeError(`\`${describeType(holder.type)}\` has no \`${callee.name}\`.`, line);
    }

    if (callee.kind !== "name") {
      const value = this.read(this.evaluate(callee), line);
      return this.callValue(value, args.map((arg) => this.evaluate(arg)), line);
    }

    const { name } = callee;
    const values = args.map((arg) => this.evaluate(arg));
    const variable = this.findVariable(name);
    if (variable) {
      return this.callValue(this.read({ type: variable.cell.type, value: undefined, cell: variable.cell }, line), values, line);
    }
    const { self } = this.frame;
    if (self?.value instanceof StructValue) {
      const methods = this.program.structs.get(self.value.name)?.methods ?? [];
      const method = pickFunction(methods.filter((candidate) => candidate.name === name), values);
      if (method) return this.callFunction(method, values, line, { self });
    }
    const functions = this.program.functions.get(name);
    if (functions) return this.callFunction(pickFunction(functions, values) ?? functions[0], values, line);
    const standard = STANDARD_FUNCTIONS[name];
    if (standard) return this.runQuietly(() => standard(this, values, line));
    throw new CodeError(`There is no function \`${name}\`. Check the spelling, or write it first.`, line);
  }

  private evaluateNew(
    { type: declaredType, args, isBraced, count }: Extract<Expression, { kind: "new" }>,
    line: number,
  ): Result {
    const type = this.resolveType(declaredType, line);
    const { heap } = this.program;
    this.checkSize(heap.length, line);
    this.markChanged();
    if (count) {
      const length = this.readCount(this.evaluate(count), line);
      const arrayType: SequenceType = { kind: "array", element: type };
      const sequence = new Sequence(arrayType);
      for (let position = 0; position < length; position += 1) {
        sequence.cells.push(this.createCell(type, this.createDefault(type, isBraced, line)));
      }
      heap.push(this.createCell(arrayType, sequence));
      return { type: { kind: "pointer", to: type }, value: new Place(sequence.cells[0] ?? null, sequence) };
    }
    const values = args.map((arg) => this.evaluate(arg));
    const value =
      values.length === 0 && !isBraced
        ? this.createDefault(type, false, line)
        : this.construct(type, values, isBraced, line);
    const cell = this.createCell(type, value);
    heap.push(cell);
    return { type: { kind: "pointer", to: type }, value: new Place(cell) };
  }

  private evaluateLambda(
    { captures, capturesAll, definition }: Extract<Expression, { kind: "lambda" }>,
    line: number,
  ): Result {
    const own: Scope = new Map();
    for (const { name, isReference, value } of captures) {
      if (name === "this") continue;
      if (value) {
        own.set(name, new Variable(this.copyToCell(this.evaluate(value), { kind: "auto" }, line), false, false));
        continue;
      }
      const variable = this.findVariable(name);
      if (!variable) throw new CodeError(`\`${name}\` doesn't exist.`, line);
      own.set(name, isReference ? new Variable(variable.cell, variable.isConst, true) : this.copyVariable(variable));
    }
    const { scopes } = this.frame;
    const visible =
      capturesAll === "&"
        ? [...scopes]
        : capturesAll === "="
          ? [new Map(scopes.flatMap((scope) => [...scope]).map(([name, variable]) => [name, this.copyVariable(variable)]))]
          : [];
    const type: Type = {
      kind: "function",
      parameters: definition.parameters.map((parameter) => parameter.type),
      result: definition.result ?? { kind: "auto" },
    };
    return { type, value: new Closure(definition, [...visible, own]) };
  }

  /** What a lambda copies is constant inside it. */
  private copyVariable({ cell }: Variable): Variable {
    return new Variable(this.createCell(cell.type, this.copyValue(cell.value)), true, false);
  }

  // Printing

  private print(expression: Expression, line: number): Result {
    if (expression.kind !== "binary") return RESULT_VOID;
    this.print(expression.left, line);
    const { right } = expression;
    if (right.kind === "name" && !this.findVariable(right.name)) {
      if (right.name === "endl") return this.write("\n");
      if (right.name === "fixed") {
        this.format = { ...this.format, isFixed: true };
        return RESULT_VOID;
      }
      if (right.name === "boolalpha") throw new CodeError("`boolalpha` isn't supported here.", line);
    }
    if (right.kind === "call" && right.callee.kind === "name") {
      if (right.callee.name === "setprecision") {
        this.format = { ...this.format, precision: this.readCount(this.evaluate(right.args[0]), line) };
        return RESULT_VOID;
      }
      if (right.callee.name === "setw") throw new CodeError("`setw` isn't supported here.", line);
    }
    const result = this.evaluate(right);
    const value = this.read(result, line);
    if (isNumberKind(result.type.kind)) {
      return this.write(printNumber(value as number | bigint, result.type.kind, this.format));
    }
    if (typeof value === "string" || result.type.kind === "string") return this.write(readText(value));
    if (value instanceof Place && result.type.kind === "pointer") {
      return this.write(value.cell ? `0x${(0x7000 + value.cell.address * 8).toString(16)}` : "0x0");
    }
    throw new CodeError(
      `\`cout\` can't print \`${describeType(result.type)}\`. Print what is inside it, one by one.`,
      line,
    );
  }

  private write(text: string): Result {
    this.output += text;
    if (this.output.length > 10_000) this.output = `${this.output.slice(0, 10_000)}\n…`;
    this.markChanged();
    return RESULT_VOID;
  }
}

export const isNull = ({ cell, sequence }: Place) => cell === null && sequence === null;

export const toResult = (cell: Cell): Result => ({
  type: cell.type,
  value: cell.value,
  cell,
  isElement: true,
});

const countValues = (count: number) => (count === 1 ? "1 value" : `${count} values`);

const acceptsCount = (parameters: FunctionDefinition["parameters"], count: number) =>
  count <= parameters.length &&
  count >= parameters.filter(({ defaultValue }) => !defaultValue).length;

function pickFunction(functions: FunctionDefinition[], args: Result[]): FunctionDefinition | undefined {
  const countMatches = ({ parameters }: FunctionDefinition) =>
    parameters.filter(({ type }, position) => args[position] && areSameTypes(type, args[position].type)).length;
  return functions
    .filter(({ parameters }) => acceptsCount(parameters, args.length))
    .sort((left, right) => countMatches(right) - countMatches(left))[0];
}

function hasSameParameters(left: FunctionDefinition, right: FunctionDefinition): boolean {
  return (
    left.parameters.length === right.parameters.length &&
    left.parameters.every(({ type }, position) => areSameTypes(type, right.parameters[position].type))
  );
}

/** Finds `cout` at the start of `cout << a << b`. */
function isPrinting(expression: Expression): boolean {
  let start = expression;
  while (start.kind === "binary" && start.operator === "<<") start = start.left;
  return start.kind === "name" && (start.name === "cout" || start.name === "cerr");
}
