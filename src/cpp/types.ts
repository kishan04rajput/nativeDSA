import { isNumberKind } from "./numbers";
import type { SequenceKind, Type } from "./syntax";

export const INT: Type = { kind: "int" };
export const BOOL: Type = { kind: "bool" };
export const CHAR: Type = { kind: "char" };
export const SIZE: Type = { kind: "size_t" };
export const VOID: Type = { kind: "void" };
export const TEXT: SequenceType = { kind: "string", element: CHAR };

const SEQUENCE_KINDS = new Set<string>([
  "vector", "array", "string", "deque", "list", "stack", "queue", "priority_queue",
  "set", "multiset", "map", "unordered_set", "unordered_map",
] satisfies SequenceKind[]);

export type SequenceType = Extract<Type, { element: Type }>;

export const isSequenceType = (type: Type): type is SequenceType => SEQUENCE_KINDS.has(type.kind);

/** Containers that hold what they hold by key. */
export const isKeyed = (kind: string) => /set|map/.test(kind);
export const isUnordered = (kind: string) => kind.startsWith("unordered");
/** Containers that can jump to any position. */
export const isIndexed = (kind: string) => ["vector", "array", "string", "deque"].includes(kind);

export function areSameTypes(left: Type, right: Type): boolean {
  if (isSequenceType(left) && isSequenceType(right)) {
    return left.kind === right.kind && areSameTypes(left.element, right.element);
  }
  if (left.kind === "pair" && right.kind === "pair") {
    return areSameTypes(left.first, right.first) && areSameTypes(left.second, right.second);
  }
  if (left.kind === "struct" && right.kind === "struct") return left.name === right.name;
  if (left.kind === "pointer" && right.kind === "pointer") return areSameTypes(left.to, right.to);
  if (left.kind === "iterator" && right.kind === "iterator") {
    return (
      Boolean(left.isReversed) === Boolean(right.isReversed) &&
      areSameTypes(left.container, right.container)
    );
  }
  return left.kind === right.kind;
}

export function describeType(type: Type): string {
  if (isNumberKind(type.kind)) return type.kind;
  switch (type.kind) {
    case "string":
      return "string";
    case "map":
    case "unordered_map": {
      const { first, second } = type.element as Extract<Type, { kind: "pair" }>;
      return `${type.kind}<${describeType(first)}, ${describeType(second)}>`;
    }
    case "array":
      return `${describeType(type.element)}[]`;
    case "pair":
      return `pair<${describeType(type.first)}, ${describeType(type.second)}>`;
    case "struct":
      return type.name;
    case "pointer":
      return `${describeType(type.to)}*`;
    case "iterator":
      return `${describeType(type.container)}::iterator`;
    case "function":
      return "function";
    case "order":
      return type.name;
    case "literal":
      return "text";
    case "list-of-values":
      return "list of values";
    default:
      return "element" in type ? `${type.kind}<${describeType(type.element)}>` : type.kind;
  }
}
