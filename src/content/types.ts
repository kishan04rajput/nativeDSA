import type { Hints } from "@/scene/hints";

/** Text fields may contain `inline code` in backticks. */
export type Step = {
  story: string;
  task: string;
  /** C++ code that solves the task. "Type it for me" types it. */
  solution: string;
  /**
   * C++ code that prints what matters. The task is solved when it prints the same
   * after the code of the user as after the solution.
   */
  check: string;
  outcome: string;
  /** Code that is already in the editor when the step begins. */
  starter?: string;
};

export type Lesson = {
  slug: string;
  title: string;
  summary: string;
  track: TrackName;
  /** C++ code that runs before the first step. */
  setup: string;
  hints?: Hints;
  steps: Step[];
  cost: { time: string; space: string; reason: string };
  /** What to remember, as code and its meaning. */
  takeaways: { code: string; meaning: string }[];
};

export type TrackName =
  | "C++ and STL"
  | "Searching"
  | "Sorting"
  | "Recursion"
  | "Lists, stacks and queues"
  | "Hashing"
  | "Trees"
  | "Heaps"
  | "Divide and conquer"
  | "Greedy choices"
  | "Dynamic programming"
  | "Graphs"
  | "Shortest and cheapest paths";

export type Challenge = {
  slug: string;
  title: string;
  summary: string;
  track: TrackName;
  /** Says where to end up, never how. */
  brief: string;
  hint: string;
  setup: string;
  hints?: Hints;
  starter?: string;
  solution: string;
  /** Works like the check of a step. */
  check: string;
};
