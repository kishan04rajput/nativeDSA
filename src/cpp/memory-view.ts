import type { Frame } from "./interpreter";
import { isNumberKind, printNumber } from "./numbers";
import type { SequenceKind } from "./syntax";
import { describeType } from "./types";
import { Place, Sequence, StructValue, type Cell, type Program } from "./values";

/** A copy of the memory for the screen. It never changes, so it can wait to be drawn. */
export type MemoryView = {
  /** The function that is running comes last. */
  frames: { name: string; variables: VariableView[] }[];
  /** What was created with `new`. */
  heap: ValueView[];
  /** Which variables the running function used as an index, by the address of the container. */
  indexNames: ReadonlyMap<number, readonly string[]>;
};

export type VariableView = { name: string; type: string; isReference: boolean; value: ValueView };

export type ValueView = { address: number; bead: number; origin: number | null } & (
  | { kind: "value"; text: string; type: string }
  /** Created without a value, or gone. */
  | { kind: "nothing" }
  | { kind: "sequence"; container: SequenceKind; items: ValueView[] }
  | { kind: "struct"; name: string; fields: { name: string; value: ValueView }[] }
  | {
      kind: "place";
      isPointer: boolean;
      state: "valid" | "null" | "end" | "gone";
      /** The address of what it points to. */
      target: number | null;
      /** The value of the object it points to, when it has one to show. */
      targetText: string | null;
      /** The address of the container it belongs to. */
      container: number | null;
      position: number | null;
    }
  | { kind: "function" }
);

/** The plain fields of an object, the same text that its own bead has. */
function describeObject({ value }: Cell): string | null {
  if (!(value instanceof StructValue)) return null;
  const texts = [...value.fields.values()].flatMap(({ type, value: field }) =>
    isNumberKind(type.kind) && field !== undefined ? [printNumber(field as number, type.kind)] : [],
  );
  return texts.length > 0 ? texts.join(", ") : null;
}

export function viewMemory(program: Program, frames: Frame[]): MemoryView {
  /** Containers don't know their address, but the spots that hold them do. */
  const addresses = new Map<Sequence, number>();
  const waitingPlaces: { view: ValueView & { kind: "place" }; sequence: Sequence }[] = [];

  const viewCell = (cell: Cell): ValueView => {
    const { address, bead, origin, value, type } = cell;
    const base = { address, bead, origin };
    if (cell.ending || value === undefined) return { ...base, kind: "nothing" };
    if (isNumberKind(type.kind)) {
      const text = type.kind === "bool" ? (value ? "true" : "false") : printNumber(value as number, type.kind);
      return { ...base, kind: "value", text, type: type.kind };
    }
    if (typeof value === "string") return { ...base, kind: "value", text: value, type: "string" };
    if (value instanceof Sequence) {
      addresses.set(value, address);
      return { ...base, kind: "sequence", container: value.type.kind, items: value.cells.map(viewCell) };
    }
    if (value instanceof StructValue) {
      const fields = [...value.fields].map(([name, field]) => ({ name, value: viewCell(field) }));
      return { ...base, kind: "struct", name: value.name, fields };
    }
    if (value instanceof Place) {
      const { cell: target, sequence } = value;
      const index = target && sequence ? sequence.cells.indexOf(target) : -1;
      const isReversed = type.kind === "iterator" && type.isReversed;
      const view: ValueView & { kind: "place" } = {
        ...base,
        kind: "place",
        isPointer: type.kind === "pointer",
        state: target ? (target.ending ? "gone" : "valid") : sequence ? "end" : "null",
        target: target && !target.ending ? target.address : null,
        targetText: target && !target.ending ? describeObject(target) : null,
        container: null,
        position: index >= 0 ? index : target === null && sequence ? (isReversed ? -1 : sequence.cells.length) : null,
      };
      if (sequence) waitingPlaces.push({ view, sequence });
      return view;
    }
    return { ...base, kind: "function" };
  };

  const view: MemoryView = {
    frames: frames.map(({ name, scopes }) => {
      // An inner variable hides an outer one with the same name.
      const variables = new Map(scopes.flatMap((scope) => [...scope]));
      return {
        name,
        variables: [...variables].map(([variableName, { cell, isReference }]) => ({
          name: variableName,
          type: describeType(cell.type),
          isReference,
          value: viewCell(cell),
        })),
      };
    }),
    heap: program.heap.map(viewCell),
    indexNames: new Map([...frames[frames.length - 1].indexNames].map(([address, names]) => [address, [...names]])),
  };
  for (const { view: place, sequence } of waitingPlaces) place.container = addresses.get(sequence) ?? null;
  return view;
}
