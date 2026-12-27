import Storage from "expo-sqlite/kv-store";

/** A text in the phone's storage that components can read with useSyncExternalStore. */
export function createStoredText(key: string, initial: string) {
  const listeners = new Set<() => void>();
  let text: string | null = null;

  return {
    read(): string {
      text ??= Storage.getItemSync(key) ?? initial;
      return text;
    },

    write(next: string): void {
      text = next;
      Storage.setItemSync(key, next);
      for (const notify of listeners) notify();
    },

    subscribe(notify: () => void): () => void {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
  };
}
