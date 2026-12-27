import { useEffect, useState } from "react";
import type { Program } from "@/cpp/values";
import { previewCode, type CodePreview } from "@/session/code-preview";

const PREVIEW_DELAY = 300;

/** Runs the code on a copy once the person stops typing for a moment. */
export function useCodePreview(program: Program, code: string): CodePreview | null {
  const [shown, setShown] = useState<{ program: Program; code: string; preview: CodePreview | null } | null>(null);

  useEffect(() => {
    const timer = setTimeout(
      () => setShown({ program, code, preview: previewCode(program, code) }),
      PREVIEW_DELAY,
    );
    return () => clearTimeout(timer);
  }, [program, code]);

  return shown?.program === program && code.trim() !== "" ? shown.preview : null;
}
