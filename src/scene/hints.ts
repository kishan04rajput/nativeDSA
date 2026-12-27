/** Reads a whole number from the function that is running. */
export type ReadNumber = (name: string) => number | null;

/** The first and the last position, both included. */
export type Span = [first: number, last: number];

/** Tells the stage what a container means. Without a hint it's a thread of beads. */
export type Hint = {
  drawing?: "thread" | "grid" | "graph" | "heap" | "forest" | "buckets" | "hidden";
  /** The part that still matters. The rest gets half as bright. */
  active?: (read: ReadNumber, length: number) => Span | null;
  /** The part that is finished. */
  done?: (read: ReadNumber, length: number) => Span | null;
  /** Labels for the rows and columns of a grid. They can come from a text variable. */
  rows?: string[] | string;
  columns?: string[] | string;
  /** The text of beads that mean "nothing here", like an empty square. */
  quietText?: string;
  graph?: GraphHint;
};

export type GraphHint = {
  /** Where each node goes, from 0 to 1 in both directions. */
  positions: [x: number, y: number][];
  names?: string[];
  isDirected?: boolean;
  /** A container that says which nodes were reached. */
  visited?: string;
  /** A container whose values are written below the nodes. */
  notes?: string;
  /** A container with the node each one was reached from. */
  parents?: string;
  /** The variable with the node that the code is working on. */
  current?: string;
};

export type Hints = Record<string, Hint>;

/** Pairs of names that nearly always mean "from here to there". */
export const RANGE_NAMES = [
  ["left", "right"],
  ["low", "high"],
  ["start", "end"],
] as const;
