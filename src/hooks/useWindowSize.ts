import { useWindowDimensions } from "react-native";

export type WindowSize = { width: number; height: number; fontScale: number };

export function useWindowSize(): WindowSize {
  return useWindowDimensions();
}
