import { useMemo, useSyncExternalStore } from "react";
import { createStoredText } from "./stored-text";

const NOTHING = "{}";
const storedResults = createStoredText("nativeDSA.solved-challenges", NOTHING);

/** The fewest tries for each solved challenge, by slug. */
type BestResults = Record<string, number>;

function parseResults(storedValue: string): BestResults {
  try {
    const results: unknown = JSON.parse(storedValue);
    if (typeof results !== "object" || results === null) return {};
    return Object.fromEntries(Object.entries(results).filter(([, tries]) => typeof tries === "number"));
  } catch {
    return {};
  }
}

export function saveResult(slug: string, tries: number): void {
  const results = parseResults(storedResults.read());
  if (results[slug] !== undefined && results[slug] <= tries) return;
  storedResults.write(JSON.stringify({ ...results, [slug]: tries }));
}

export function useBestResults(): BestResults {
  const storedValue = useSyncExternalStore(storedResults.subscribe, storedResults.read, () => NOTHING);
  return useMemo(() => parseResults(storedValue), [storedValue]);
}
