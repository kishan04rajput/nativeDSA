import type { ValueView } from "@/cpp/memory-view";
import type { Hint, ReadNumber, Span } from "./hints";
import type { Scene, SceneBead, SceneLabel, SceneLink, SceneMarker, Tone } from "./types";

export type NamedView<View extends ValueView = ValueView> = { name: string; view: View };

/** A variable that points at a position, drawn below the bead it points to. */
export type Pointer = { name: string; position: number };

export type FigureContext = {
  builder: SceneBuilder;
  hint: Hint;
  read: ReadNumber;
  /** Finds another variable, for drawings that combine a few. */
  findView: (name: string) => ValueView | undefined;
  looked: ReadonlySet<number>;
  tone: Tone;
};

export const PADDING = 20;
export const BEAD_SIZE = 44;
export const TITLE_HEIGHT = 26;
export const FIGURE_GAP = 18;
const CHARACTER_WIDTH = 9.8;

/** Collects what is on the stage, from top to bottom. */
export class SceneBuilder {
  top = 10;
  readonly beads: SceneBead[] = [];
  readonly links: SceneLink[] = [];
  readonly markers: SceneMarker[] = [];
  readonly labels: SceneLabel[] = [];

  constructor(readonly width: number) {}

  addTitle(text: string, address: number): void {
    this.labels.push({ key: `title-${address}`, text, x: PADDING, y: this.top, kind: "title" });
    this.top += TITLE_HEIGHT;
  }

  addNote(key: string, text: string, x: number, y: number): void {
    this.labels.push({ key: `note-${key}`, text, x, y, kind: "note" });
  }

  build(calls: string[]): Scene {
    const right = Math.max(this.width, ...this.beads.map(({ x, width }) => x + width / 2 + PADDING));
    return {
      width: right,
      height: this.top,
      calls,
      labels: this.labels,
      beads: this.beads,
      links: this.links,
      markers: this.markers,
    };
  }
}

export const measureText = (text: string) => text.length * CHARACTER_WIDTH;

export const measureBead = (text: string, height: number) =>
  Math.max(height, Math.round(measureText(text) + height * 0.45));

export const isInside = (position: number, span: Span | null | undefined) =>
  span != null && position >= span[0] && position <= span[1];
