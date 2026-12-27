import { useCallback, useRef } from "react";
import type { LayoutChangeEvent, ScrollViewInstance } from "react-native";

type Place = { y: number; height: number };

/**
 * Brings items of a short list into view. Short lists use a plain scroll view, because
 * FlashList can measure them again and again on the website until React stops it.
 */
export function useScrollToItem() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const heightRef = useRef(0);
  const placesRef = useRef(new Map<string, Place>());

  const rememberHeight = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    heightRef.current = nativeEvent.layout.height;
  }, []);

  const rememberItem = useCallback((key: string, { nativeEvent }: LayoutChangeEvent) => {
    const { y, height } = nativeEvent.layout;
    placesRef.current.set(key, { y, height });
  }, []);

  /** `position` is 0 for the top of the view, 1 for its bottom, or anything in between. */
  const scrollToItem = useCallback((key: string, position: number, margin = 0) => {
    const place = placesRef.current.get(key);
    if (!place) return;
    const room = heightRef.current - place.height;
    const y = place.y - room * position + margin * (position * 2 - 1);
    scrollRef.current?.scrollTo({ y: Math.max(y, 0), animated: true });
  }, []);

  return { scrollRef, rememberHeight, rememberItem, scrollToItem };
}
