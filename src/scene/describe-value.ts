import type { ValueView } from "@/cpp/memory-view";

/** A value as short text, for one bead. */
export function describeValue(view: ValueView): string {
  switch (view.kind) {
    case "value":
      return view.type === "char" ? view.text.replace(" ", "␣") : view.text;
    case "nothing":
      return "?";
    case "sequence":
      if (view.container === "string") return view.items.map(readCharacter).join("") || "“”";
      return view.items.length === 0 ? "{ }" : view.items.map(describeValue).join(" ");
    case "struct": {
      const values = view.fields
        .filter(({ value }) => value.kind !== "place" && value.kind !== "function")
        .map(({ value }) => describeValue(value));
      return view.name === "entry" ? values.join(" → ") : values.join(", ");
    }
    case "place":
      return view.state === "null" ? "null" : view.state === "gone" ? "gone" : (view.targetText ?? "→");
    case "function":
      return "ƒ";
  }
}

/** A value inside a container. `true` and `false` get as short as the numbers that C++ prints. */
export function describeItem(view: ValueView): string {
  if (view.kind === "value" && view.type === "bool") return view.text === "true" ? "1" : "0";
  // The biggest `int` stands for "no answer yet" in most algorithms.
  return view.kind === "value" && view.text === "2147483647" ? "∞" : describeValue(view);
}

const readCharacter = (view: ValueView) => (view.kind === "value" ? view.text : "?");

export function readWholeNumber(view: ValueView | undefined): number | null {
  if (view?.kind !== "value" || !/^-?\d+$/.test(view.text)) return null;
  return Number(view.text);
}

/** `true` and `1` both mean that something happened. */
export const isTruthy = (view: ValueView | undefined) =>
  view?.kind === "value" && view.text !== "false" && view.text !== "0";
