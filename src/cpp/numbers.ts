import { CodeError } from "./code-error";
import type { NumberKind, Type } from "./syntax";

/** Later kinds win when two different ones meet in one calculation. */
const RANKS: NumberKind[] = ["int", "unsigned", "long long", "size_t", "float", "double"];

const INT_LIMIT = 2 ** 31;
const LONG_LIMIT = 2n ** 63n;

export function isNumberKind(kind: Type["kind"]): kind is NumberKind {
  return kind === "bool" || kind === "char" || RANKS.includes(kind as NumberKind);
}

const isBig = (kind: NumberKind) => kind === "long long" || kind === "size_t";
export const isDecimal = (kind: NumberKind) => kind === "float" || kind === "double";

export function getCommonKind(left: NumberKind, right: NumberKind): NumberKind {
  return RANKS[Math.max(RANKS.indexOf(left), RANKS.indexOf(right), 0)];
}

export function convertNumber(
  value: number | bigint,
  to: NumberKind,
  line: number,
): number | bigint {
  if (to === "bool") return Number(value) === 0 ? 0 : 1;
  if (to === "double") return Number(value);
  if (to === "float") return Math.fround(Number(value));
  if (typeof value === "number") {
    if (!Number.isInteger(value)) value = Math.trunc(value);
    const limit = isBig(to) ? 2 ** 64 : 2 ** 32;
    if (Number.isNaN(value) || Math.abs(value) >= limit) {
      throw new CodeError(`This number doesn't fit in \`${to}\`.`, line);
    }
  }
  switch (to) {
    case "char":
      return Number(BigInt.asIntN(8, BigInt(value)));
    case "int":
      return typeof value === "number" ? value | 0 : Number(BigInt.asIntN(32, value));
    case "unsigned":
      return typeof value === "number" ? value >>> 0 : Number(BigInt.asUintN(32, value));
    case "long long":
      return BigInt.asIntN(64, BigInt(value));
    case "size_t":
      return BigInt.asUintN(64, BigInt(value));
  }
}

type NumberResult = { kind: NumberKind; value: number | bigint };

const COMPARISONS: Record<string, (left: number | bigint, right: number | bigint) => boolean> = {
  "==": (left, right) => left === right,
  "!=": (left, right) => left !== right,
  "<": (left, right) => left < right,
  ">": (left, right) => left > right,
  "<=": (left, right) => left <= right,
  ">=": (left, right) => left >= right,
};

export function calculate(
  operator: string,
  left: NumberResult,
  right: NumberResult,
  line: number,
): NumberResult {
  const isShift = operator === "<<" || operator === ">>";
  const kind = isShift ? getCommonKind(left.kind, "int") : getCommonKind(left.kind, right.kind);
  const leftValue = convertNumber(left.value, kind, line);

  if (isShift) return shift(operator, kind, leftValue, Number(right.value), line);
  const rightValue = convertNumber(right.value, kind, line);
  if (COMPARISONS[operator]) {
    return { kind: "bool", value: COMPARISONS[operator](leftValue, rightValue) ? 1 : 0 };
  }
  if (isDecimal(kind)) {
    const value = calculateDecimal(operator, Number(leftValue), Number(rightValue), line);
    return { kind, value: kind === "float" ? Math.fround(value) : value };
  }
  if ((operator === "/" || operator === "%") && Number(rightValue) === 0) {
    throw new CodeError("This divides by zero, which crashes a real program.", line);
  }
  const value =
    typeof leftValue === "bigint"
      ? calculateBig(operator, leftValue, rightValue as bigint)
      : calculateSmall(operator, leftValue, rightValue as number);
  return { kind, value: checkRange(value, kind, line) };
}

export function negate({ kind, value }: NumberResult, line: number): NumberResult {
  const resultKind = getCommonKind(kind, "int");
  if (isDecimal(resultKind)) return { kind: resultKind, value: -Number(value) };
  const wide = convertNumber(value, resultKind, line);
  // Avoids -0, which whole numbers don't have.
  const negated = typeof wide === "bigint" ? -wide : 0 - wide;
  return { kind: resultKind, value: checkRange(negated, resultKind, line) };
}

export function invertBits({ kind, value }: NumberResult, line: number): NumberResult {
  const resultKind = getCommonKind(kind, "int");
  if (isDecimal(resultKind)) throw new CodeError("`~` only works on whole numbers.", line);
  const wide = convertNumber(value, resultKind, line);
  return { kind: resultKind, value: convertNumber(typeof wide === "bigint" ? ~wide : ~wide, resultKind, line) };
}

function checkRange(value: number | bigint, kind: NumberKind, line: number): number | bigint {
  if (kind === "unsigned" || kind === "size_t") {
    // Unsigned numbers start over at 0. A product can be too big for `number`, but its low bits matter.
    return kind === "size_t" ? BigInt.asUintN(64, value as bigint) : Number(BigInt.asUintN(32, BigInt(value)));
  }
  const isTooBig =
    kind === "long long"
      ? value >= LONG_LIMIT || value < -LONG_LIMIT
      : value >= INT_LIMIT || value < -INT_LIMIT;
  if (isTooBig) {
    const advice = kind === "int" ? " Use `long long` for numbers this big." : "";
    throw new CodeError(`The result doesn't fit in \`${kind}\`, so it overflows.${advice}`, line);
  }
  return value;
}

function calculateSmall(operator: string, left: number, right: number): number | bigint {
  switch (operator) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      // Goes through bigint, because `number` loses the low bits of a very big product.
      return Number.isSafeInteger(left * right) ? left * right || 0 : BigInt(left) * BigInt(right);
    case "/":
      return Math.trunc(left / right) || 0;
    case "%":
      return left % right || 0;
    case "&":
      return left & right;
    case "|":
      return left | right;
    default:
      return left ^ right;
  }
}

function calculateBig(operator: string, left: bigint, right: bigint): bigint {
  switch (operator) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      return left * right;
    case "/":
      return left / right;
    case "%":
      return left % right;
    case "&":
      return left & right;
    case "|":
      return left | right;
    default:
      return left ^ right;
  }
}

function calculateDecimal(operator: string, left: number, right: number, line: number): number {
  switch (operator) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      return left * right;
    case "/":
      return left / right;
    default:
      throw new CodeError(`\`${operator}\` only works on whole numbers.`, line);
  }
}

function shift(
  operator: string,
  kind: NumberKind,
  value: number | bigint,
  distance: number,
  line: number,
): NumberResult {
  if (isDecimal(kind)) throw new CodeError(`\`${operator}\` only works on whole numbers.`, line);
  const bits = isBig(kind) ? 64 : 32;
  if (distance < 0 || distance >= bits) {
    throw new CodeError(`\`${kind}\` has ${bits} bits, so it can't shift by ${distance}.`, line);
  }
  const wide = BigInt(value);
  const shifted = operator === "<<" ? wide << BigInt(distance) : wide >> BigInt(distance);
  return { kind, value: checkRange(isBig(kind) ? shifted : Number(shifted), kind, line) };
}

/** Writes a number the way `cout` does. */
export function printNumber(
  value: number | bigint,
  kind: NumberKind,
  format: { precision: number; isFixed: boolean } = { precision: 6, isFixed: false },
): string {
  if (kind === "char") return String.fromCharCode(Number(value));
  if (!isDecimal(kind)) return String(value);
  const number = Number(value);
  if (!Number.isFinite(number)) return Number.isNaN(number) ? "nan" : number > 0 ? "inf" : "-inf";
  if (format.isFixed) return number.toFixed(format.precision);
  if (number === 0) return Object.is(number, -0) ? "-0" : "0";
  const precision = Math.max(format.precision, 1);
  const [digits, exponentText] = number.toExponential(precision - 1).split("e");
  const exponent = Number(exponentText);
  const trim = (text: string) => (text.includes(".") ? text.replace(/\.?0+$/, "") : text);
  if (exponent < -4 || exponent >= precision) {
    const sign = exponent < 0 ? "-" : "+";
    return `${trim(digits)}e${sign}${String(Math.abs(exponent)).padStart(2, "0")}`;
  }
  return trim(number.toFixed(precision - 1 - exponent));
}
