import type { ValueView } from "@/cpp/memory-view";
import { FIGURE_GAP, measureBead, measureText, PADDING, type FigureContext, type NamedView } from "./builder";
import { describeItem, describeValue } from "./describe-value";
import type { SequenceView } from "./thread";

const CELL_GAP = 5;

export function isGrid(view: SequenceView): boolean {
  return (
    view.items.length > 0 &&
    view.items.every((item) => item.kind === "sequence" && item.container !== "string")
  );
}

/** Rows of beads. Used for tables, and for a list of lists. */
export function addGrid(
  { builder, hint, looked, tone, findView }: FigureContext,
  { name, view }: NamedView<SequenceView>,
): void {
  builder.addTitle(name, view.address);
  const rows = view.items as SequenceView[];
  const texts = rows.map((row) => row.items.map(describeItem));
  const columnCount = Math.max(1, ...texts.map((row) => row.length));
  const rowNames = readNames(hint.rows, findView);
  const columnNames = readNames(hint.columns, findView);
  const nameWidth = Math.max(18, ...rows.map((_, index) => measureText(rowNames?.[index] ?? String(index)) + 8));
  const room = builder.width - PADDING * 2 - nameWidth;
  const height = Math.max(26, Math.min(38, Math.floor(room / columnCount) - CELL_GAP));
  const width = Math.max(...texts.flat().map((text) => measureBead(text, height)), height);

  const left = PADDING + nameWidth;
  for (let column = 0; column < columnCount; column += 1) {
    const text = columnNames?.[column] ?? String(column);
    builder.addNote(
      `${view.address}-column-${column}`,
      text,
      left + column * (width + CELL_GAP) + width / 2 - measureText(text) / 2.4,
      builder.top,
    );
  }
  builder.top += 20;

  rows.forEach((row, rowIndex) => {
    const y = builder.top + height / 2;
    const rowName = rowNames?.[rowIndex] ?? String(rowIndex);
    builder.addNote(`${view.address}-row-${rowIndex}`, rowName, PADDING, y - 10);
    if (row.items.length > 0) {
      builder.links.push({
        key: `row-${row.address}`,
        points: [
          { x: left, y },
          { x: left + row.items.length * (width + CELL_GAP) - CELL_GAP, y },
        ],
        kind: "thread",
        isDim: true,
      });
    }
    row.items.forEach((item, column) => {
      const isLooked = looked.has(item.bead);
      builder.beads.push({
        id: item.bead,
        x: left + column * (width + CELL_GAP) + width / 2,
        y,
        width,
        height,
        text: texts[rowIndex][column],
        tone: texts[rowIndex][column] === hint.quietText ? "plain" : tone,
        isDim: false,
        isDone: false,
        isLooked,
        origin: item.origin,
        description: `${name}, row ${rowName}, column ${columnNames?.[column] ?? column}: ${texts[rowIndex][column]}`,
      });
    });
    builder.top += height + CELL_GAP;
  });
  builder.top += FIGURE_GAP;
}

/** Labels written out, or the letters of a text variable after an empty first one. */
function readNames(
  names: string[] | string | undefined,
  findView: (name: string) => ValueView | undefined,
): string[] | undefined {
  if (typeof names !== "string") return names;
  const view = findView(names);
  return view?.kind === "sequence" ? ["–", ...view.items.map(describeValue)] : undefined;
}
