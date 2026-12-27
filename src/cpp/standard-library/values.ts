import { CodeError } from "../code-error";
import type { Interpreter } from "../interpreter";
import { calculate, isNumberKind } from "../numbers";
import { CHAR, describeType, isSequenceType, isUnordered, TEXT } from "../types";
import { Place, Sequence, StructValue, type Cell, type Result, type Value } from "../values";

export function readText(value: Value): string {
  if (typeof value === "string") return value;
  if (value instanceof Sequence) {
    return String.fromCharCode(...value.cells.map((cell) => Number(cell.value)));
  }
  return "";
}

export function writeText(interpreter: Interpreter, text: string): Sequence {
  const sequence = new Sequence(TEXT);
  sequence.cells = [...text].map((character) => {
    return interpreter.createCell(CHAR, character.charCodeAt(0));
  });
  return sequence;
}

const isText = ({ type }: Result) => type.kind === "string" || type.kind === "literal";

/** `name + "!"`, where one side can also be a single character. */
export function joinTexts(interpreter: Interpreter, left: Result, right: Result, line: number): Sequence {
  const sequence = new Sequence(TEXT);
  for (const part of [left, right]) {
    const value = interpreter.read(part, line);
    if (value instanceof Sequence && isText(part)) {
      const copy = interpreter.copyValue(value) as Sequence;
      sequence.cells.push(...copy.cells);
    } else if (isText(part)) {
      sequence.cells.push(...writeText(interpreter, value as string).cells);
    } else if (part.type.kind === "char") {
      sequence.cells.push(interpreter.createCell(CHAR, value, part.cell?.bead ?? null));
    } else {
      throw new CodeError(
        `A \`string\` can't add \`${describeType(part.type)}\`. Use \`to_string(…)\` first.`,
        line,
      );
    }
  }
  interpreter.checkSize(sequence.cells.length, line);
  return sequence;
}

const fromCell = (cell: Cell): Result => ({ type: cell.type, value: cell.value, cell });

/** Below 0 when the left one comes first, 0 when both are equal, above 0 otherwise. */
export function compareValues(
  interpreter: Interpreter,
  left: Result,
  right: Result,
  line: number,
  /** For `==`, which works on more types than `<`. */
  isEqualityOnly = false,
): number {
  const leftValue = interpreter.read(left, line);
  const rightValue = interpreter.read(right, line);
  if (isNumberKind(left.type.kind) && isNumberKind(right.type.kind)) {
    const isTrue = (operator: string) =>
      calculate(
        operator,
        { kind: left.type.kind as "int", value: leftValue as number },
        { kind: right.type.kind as "int", value: rightValue as number },
        line,
      ).value === 1;
    // `nan` is neither smaller nor equal.
    return isTrue("==") ? 0 : isTrue("<") ? -1 : 1;
  }
  if (isText(left) && isText(right)) {
    const [leftText, rightText] = [readText(leftValue), readText(rightValue)];
    return leftText === rightText ? 0 : leftText < rightText ? -1 : 1;
  }
  if (leftValue instanceof Place && rightValue instanceof Place) {
    return comparePlaces(interpreter, left, right, line, isEqualityOnly);
  }
  if (leftValue instanceof Place && right.type.kind === "array") {
    return compareValues(interpreter, left, interpreter.decay(right, line), line, isEqualityOnly);
  }
  if (leftValue instanceof StructValue && rightValue instanceof StructValue) {
    return compareStructs(interpreter, left, right, line, isEqualityOnly);
  }
  if (
    leftValue instanceof Sequence && rightValue instanceof Sequence &&
    left.type.kind === right.type.kind && isSequenceType(left.type) &&
    left.type.kind !== "array" && left.type.kind !== "priority_queue"
  ) {
    if (isUnordered(left.type.kind)) {
      throw new CodeError("Comparing unordered containers isn't supported here.", line);
    }
    const length = Math.min(leftValue.cells.length, rightValue.cells.length);
    for (let position = 0; position < length; position += 1) {
      const order = compareValues(
        interpreter, fromCell(leftValue.cells[position]), fromCell(rightValue.cells[position]), line, isEqualityOnly,
      );
      if (order !== 0) return order;
    }
    return leftValue.cells.length - rightValue.cells.length;
  }
  throw new CodeError(
    `\`${describeType(left.type)}\` and \`${describeType(right.type)}\` can't be compared.`,
    line,
  );
}

function comparePlaces(
  interpreter: Interpreter,
  left: Result,
  right: Result,
  line: number,
  isEqualityOnly: boolean,
): number {
  const leftPlace = left.type.kind === "nullptr" ? new Place(null) : (interpreter.read(left, line) as Place);
  const rightPlace = right.type.kind === "nullptr" ? new Place(null) : (interpreter.read(right, line) as Place);
  const areInSameContainer = leftPlace.sequence !== null && leftPlace.sequence === rightPlace.sequence;
  if (left.type.kind === "iterator" && !areInSameContainer) {
    throw new CodeError("The two iterators belong to different containers.", line);
  }
  if (leftPlace.cell === rightPlace.cell && (leftPlace.cell !== null || areInSameContainer || leftPlace.sequence === rightPlace.sequence)) {
    if (left.type.kind === "iterator" && leftPlace.cell) interpreter.checkAlive(leftPlace.cell, line);
    return 0;
  }
  if (areInSameContainer && !isEqualityOnly) {
    return interpreter.getPosition(left, line).position - interpreter.getPosition(right, line).position;
  }
  if (isEqualityOnly) {
    if (left.type.kind === "iterator") {
      for (const { cell } of [leftPlace, rightPlace]) if (cell) interpreter.checkAlive(cell, line);
    }
    return 1;
  }
  return (leftPlace.cell?.address ?? 0) - (rightPlace.cell?.address ?? 0);
}

function compareStructs(
  interpreter: Interpreter,
  left: Result,
  right: Result,
  line: number,
  isEqualityOnly: boolean,
): number {
  const leftValue = interpreter.read(left, line) as StructValue;
  const rightValue = interpreter.read(right, line) as StructValue;
  const isPair = ({ name }: StructValue) => name === "pair" || name === "entry";
  if (isPair(leftValue) && isPair(rightValue)) {
    for (const name of ["first", "second"]) {
      const order = compareValues(
        interpreter,
        fromCell(leftValue.fields.get(name)!),
        fromCell(rightValue.fields.get(name)!),
        line,
        isEqualityOnly,
      );
      if (order !== 0) return order;
    }
    return 0;
  }
  const methods = interpreter.program.structs.get(leftValue.name)?.methods ?? [];
  const call = (operator: string, holder: Result, other: Result) => {
    const method = methods.find(({ name }) => name === `operator${operator}`);
    if (!method || leftValue.name !== rightValue.name) {
      throw new CodeError(
        `\`${leftValue.name}\` has no \`operator${operator}\`, so C++ can't compare two of them.`,
        line,
      );
    }
    const self = holder.cell ?? interpreter.createCell(holder.type, holder.value);
    return interpreter.isTrue(interpreter.callFunction(method, [other], line, { self }), line);
  };
  if (isEqualityOnly) return call("==", left, right) ? 0 : 1;
  if (call("<", left, right)) return -1;
  return call("<", right, left) ? 1 : 0;
}

/** Follows the comparator when there is one, and `<` otherwise. */
export function comesBefore(
  interpreter: Interpreter,
  comparator: Value,
  left: Result,
  right: Result,
  line: number,
): boolean {
  if (comparator === undefined) return compareValues(interpreter, left, right, line) < 0;
  return interpreter.isTrue(interpreter.callValue(comparator, [left, right], line), line);
}
