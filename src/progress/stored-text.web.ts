/** The website's version of stored-text.ts: a text in localStorage. */
export function createStoredText(key: string, initial: string) {
  const listeners = new Set<() => void>();
  let text: string | null = null;

  const readStorage = () => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  return {
    read(): string {
      text ??= readStorage() ?? initial;
      return text;
    },

    write(next: string): void {
      text = next;
      try {
        localStorage.setItem(key, next);
      } catch {
        // Private windows can refuse to store anything. It then lasts until the page closes.
      }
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
