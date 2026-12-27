import { useSyncExternalStore } from "react";
import { Dimensions } from "react-native";
import type { WindowSize } from "./useWindowSize";

/** Pages are built before anybody opens them, so they start with the size of a phone. */
const BUILD_SIZE: WindowSize = { width: 375, height: 812, fontScale: 1 };

let size: WindowSize | null = null;

const readSize = (): WindowSize => {
  size ??= Dimensions.get("window");
  return size;
};

function subscribe(notify: () => void): () => void {
  const subscription = Dimensions.addEventListener("change", ({ window }: { window: WindowSize }) => {
    size = window;
    notify();
  });
  return () => subscription.remove();
}

/** Corrects the size right after the page wakes up, which `useWindowDimensions` doesn't do. */
export function useWindowSize(): WindowSize {
  return useSyncExternalStore(subscribe, readSize, () => BUILD_SIZE);
}
