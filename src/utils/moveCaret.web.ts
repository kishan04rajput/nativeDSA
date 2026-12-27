import type { TextInputInstance } from "react-native";

/** On the website the field is a plain `textarea`. */
export function moveCaret(field: TextInputInstance | null, position: number): void {
  (field as unknown as HTMLTextAreaElement | null)?.setSelectionRange(position, position);
}
