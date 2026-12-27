import type { TextInputInstance } from "react-native";

export function moveCaret(field: TextInputInstance | null, position: number): void {
  field?.setSelection(position, position);
}
