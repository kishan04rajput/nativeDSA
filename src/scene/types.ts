/** Everything on the stage at one moment, with its place. */
export type Scene = {
  width: number;
  height: number;
  /** The functions that are running, from the outside in. */
  calls: string[];
  labels: SceneLabel[];
  beads: SceneBead[];
  links: SceneLink[];
  markers: SceneMarker[];
};

export type Tone = "gold" | "turquoise" | "coral" | "plain";

export type SceneBead = {
  /** Follows a value from one moment to the next. */
  id: number;
  /** The middle of the bead. */
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  tone: Tone;
  /** Cut off from the part that still matters. */
  isDim: boolean;
  /** In its final place. */
  isDone: boolean;
  isLooked: boolean;
  /** The bead it was copied from. */
  origin: number | null;
  /** Small text below, like the index. */
  caption?: string;
  /** Said by screen readers. */
  description: string;
};

export type SceneLink = {
  key: string;
  points: { x: number; y: number }[];
  kind: "thread" | "arrow" | "edge";
  isDim: boolean;
  isStrong?: boolean;
  text?: string;
};

export type SceneMarker = { key: string; name: string; x: number; y: number };

export type SceneLabel = {
  key: string;
  text: string;
  x: number;
  y: number;
  /** Titles name a container. Values belong to a plain variable. */
  kind: "title" | "value" | "note";
  value?: string;
};
