import { useMemo, useSyncExternalStore } from "react";
import { createStoredText } from "./stored-text";

const EMPTY_LIST = "[]";
const storedSlugs = createStoredText("nativeDSA.completed-lessons", EMPTY_LIST);

function parseSlugs(storedValue: string): string[] {
  try {
    const slugs: unknown = JSON.parse(storedValue);
    return Array.isArray(slugs) ? slugs.filter((slug) => typeof slug === "string") : [];
  } catch {
    return [];
  }
}

export function markLessonCompleted(slug: string): void {
  const slugs = parseSlugs(storedSlugs.read());
  if (slugs.includes(slug)) return;
  storedSlugs.write(JSON.stringify([...slugs, slug]));
}

export function useCompletedLessons(): string[] {
  const storedValue = useSyncExternalStore(
    storedSlugs.subscribe,
    storedSlugs.read,
    () => EMPTY_LIST,
  );
  return useMemo(() => parseSlugs(storedValue), [storedValue]);
}
