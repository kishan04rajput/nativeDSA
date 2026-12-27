import { useCallback, useEffect, useState } from "react";
import type { Moment } from "@/cpp/interpreter";
import { useReducedMotion } from "./useReducedMotion";

export const SPEEDS = [0.5, 1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];

const MOMENT_DURATION = 850;
/** One change needs no player, because the result shows it. */
const SHORTEST_PLAY = 2;

/** Plays the moments of the newest run one after the other. */
export function usePlayback(moments: Moment[]) {
  const [state, setState] = useState({ moments, position: moments.length, isPlaying: false });
  const [speed, setSpeed] = useState<Speed>(1);
  const isStill = useReducedMotion();

  // A new run starts from its first moment. Who prefers less motion sees the result at once.
  if (state.moments !== moments) {
    const canPlay = moments.length >= SHORTEST_PLAY && !isStill;
    setState({ moments, position: canPlay ? 0 : moments.length, isPlaying: canPlay });
  }
  const { position, isPlaying } = state;
  /** The position after the last moment shows the memory as it is now. */
  const isAtEnd = position >= moments.length;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => {
      setState((current) => {
        const next = current.position + 1;
        return { ...current, position: next, isPlaying: next < current.moments.length };
      });
    }, MOMENT_DURATION / speed);
    return () => clearTimeout(timer);
  }, [isPlaying, position, speed]);

  const moveTo = useCallback((next: number) => {
    setState((current) => ({
      ...current,
      position: Math.min(Math.max(next, 0), current.moments.length),
      isPlaying: false,
    }));
  }, []);

  const togglePlaying = useCallback(() => {
    setState((current) => {
      const isDone = current.position >= current.moments.length;
      return { ...current, position: isDone ? 0 : current.position, isPlaying: isDone || !current.isPlaying };
    });
  }, []);

  return {
    canPlay: moments.length >= SHORTEST_PLAY,
    moment: isAtEnd ? null : moments[position],
    position,
    isPlaying,
    isAtEnd,
    speed,
    setSpeed,
    moveTo,
    togglePlaying,
  };
}

export type Playback = ReturnType<typeof usePlayback>;
