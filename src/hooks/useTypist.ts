import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

const CHARACTER_DELAY = 26;
const SUBMIT_DELAY = 350;
/** Long code types more characters at a time, so nobody has to wait for it. */
const MOST_KEYSTROKES = 110;

/** Controls the code field, which can also type and run code by itself. */
export function useTypist(submit: (code: string) => void, initialText = "") {
  const [input, setInput] = useState(initialText);
  const [isTyping, setIsTyping] = useState(false);
  const isStill = useReducedMotion();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTyping = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    setIsTyping(false);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  /** The person takes over, so the typist lets go. */
  const changeInput = useCallback(
    (nextInput: string) => {
      stopTyping();
      setInput(nextInput);
    },
    [stopTyping],
  );

  const typeCode = useCallback(
    (from: string, code: string) => {
      stopTyping();
      const finish = () => {
        stopTyping();
        setInput("");
        submit(code);
      };
      if (isStill) {
        finish();
        return;
      }
      const keystrokes = createKeystrokes(from, code);
      const typeNext = (position: number) => {
        setInput(keystrokes[position]);
        const isLast = position === keystrokes.length - 1;
        timerRef.current = setTimeout(
          isLast ? finish : () => typeNext(position + 1),
          isLast ? SUBMIT_DELAY : CHARACTER_DELAY,
        );
      };
      setIsTyping(true);
      typeNext(0);
    },
    [isStill, stopTyping, submit],
  );

  return { input, isTyping, changeInput, typeCode, stopTyping };
}

/** Keeps what both texts start and end with, and types what is in between. */
function createKeystrokes(from: string, to: string): string[] {
  const shortestLength = Math.min(from.length, to.length);
  let sameAtStart = 0;
  while (sameAtStart < shortestLength && from[sameAtStart] === to[sameAtStart]) sameAtStart += 1;
  let sameAtEnd = 0;
  while (
    sameAtEnd < shortestLength - sameAtStart &&
    from[from.length - 1 - sameAtEnd] === to[to.length - 1 - sameAtEnd]
  ) {
    sameAtEnd += 1;
  }
  const end = to.length - sameAtEnd;
  const step = Math.max(1, Math.ceil((end - sameAtStart) / MOST_KEYSTROKES));
  const keystrokes: string[] = [];
  for (let position = sameAtStart + step; position < end; position += step) {
    keystrokes.push(to.slice(0, position) + to.slice(end));
  }
  return [...keystrokes, to];
}
