import type { ValueView } from "@/cpp/memory-view";
import {
  BEAD_SIZE,
  FIGURE_GAP,
  isInside,
  measureBead,
  PADDING,
  type FigureContext,
  type NamedView,
  type Pointer,
} from "./builder";
import { describeItem } from "./describe-value";

export type SequenceView = Extract<ValueView, { kind: "sequence" }>;

const BEAD_GAP = 8;
const SMALLEST_BEAD = 34;
const CAPTION_HEIGHT = 17;
const MARKER_HEIGHT = 20;

/** The names of the two ends, where they matter. */
const ENDS: Partial<Record<SequenceView["container"], { first?: string; last?: string }>> = {
  stack: { last: "top" },
  queue: { first: "front", last: "back" },
};

const hasIndexes = (container: SequenceView["container"]) =>
  ["vector", "array", "string", "deque"].includes(container);

/** One container as beads on a thread. A long one continues on the next line. */
export function addThread(
  { builder, hint, read, looked, tone }: FigureContext,
  { name, view }: NamedView<SequenceView>,
  pointers: Pointer[],
): void {
  builder.addTitle(name, view.address);
  const { items, container, address } = view;
  const key = `thread-${address}`;
  if (items.length === 0) {
    const y = builder.top + BEAD_SIZE / 2;
    builder.links.push({
      key,
      points: [{ x: PADDING, y }, { x: PADDING + BEAD_SIZE * 2, y }],
      kind: "thread",
      isDim: true,
    });
    builder.addNote(key, "empty", PADDING + BEAD_SIZE * 2 + 10, y - 10);
    addMarkers(builder, address, pointers, () => ({ x: PADDING + BEAD_SIZE, y: y + BEAD_SIZE / 2 }));
    builder.top += BEAD_SIZE + FIGURE_GAP;
    return;
  }

  const texts = items.map(describeItem);
  const room = builder.width - PADDING * 2;
  const fittingSize = Math.floor(room / items.length) - BEAD_GAP;
  const size = Math.max(SMALLEST_BEAD, Math.min(BEAD_SIZE, fittingSize));
  const active = hint.active?.(read, items.length);
  const done = hint.done?.(read, items.length);
  const ends = ENDS[container];
  const isIndexed = hasIndexes(container);

  const rows: { x: number; width: number }[][] = [[]];
  let x = PADDING;
  for (const text of texts) {
    const width = measureBead(text, size);
    if (x + width > builder.width - PADDING && rows[rows.length - 1].length > 0) {
      rows.push([]);
      x = PADDING;
    }
    rows[rows.length - 1].push({ x: x + width / 2, width });
    x += width + BEAD_GAP;
  }

  const rowOf = new Map<number, number>();
  let position = 0;
  rows.forEach((row, index) => row.forEach(() => rowOf.set(position++, index)));
  /** Position `length` is one after the last bead, where `end()` points. */
  const getRow = (pointed: number) => rowOf.get(Math.min(Math.max(pointed, 0), items.length - 1))!;

  position = 0;
  const places: { x: number; y: number }[] = [];
  rows.forEach((row, rowIndex) => {
    const y = builder.top + size / 2;
    const start = position;
    const isRowActive = row.some((_, offset) => !active || isInside(start + offset, active));
    builder.links.push({
      key: `${key}-${rowIndex}`,
      points: [
        { x: row[0].x - row[0].width / 2 - 8, y },
        { x: row[row.length - 1].x + row[row.length - 1].width / 2 + 8, y },
      ],
      kind: "thread",
      isDim: !isRowActive,
    });
    for (const { x: beadX, width } of row) {
      const item = items[position];
      const isDim = active != null && !isInside(position, active);
      const isDone = isInside(position, done);
      const isFirst = position === 0;
      const isLast = position === items.length - 1;
      const endName = [isFirst && ends?.first, isLast && ends?.last].filter(Boolean).join(", ");
      const state = [isDim && "cut off", isDone && "in place", looked.has(item.bead) && "being compared"];
      builder.beads.push({
        id: item.bead,
        x: beadX,
        y,
        width,
        height: size,
        text: texts[position],
        tone,
        isDim,
        isDone,
        isLooked: looked.has(item.bead),
        origin: item.origin,
        caption: isIndexed ? String(position) : endName || undefined,
        description: [
          isIndexed ? `${name} at ${position}: ${texts[position]}` : `${name}: ${texts[position]}`,
          ...state.filter(Boolean),
        ].join(", "),
      });
      places.push({ x: beadX, y: y + size / 2 });
      position += 1;
    }
    const rowPointers = pointers.filter((pointer) => getRow(pointer.position) === rowIndex);
    const stacked = countStacked(rowPointers);
    builder.top += size + CAPTION_HEIGHT + stacked * MARKER_HEIGHT + (rowIndex < rows.length - 1 ? 6 : 0);
  });

  addMarkers(builder, address, pointers, (pointed) => {
    const row = rows[getRow(pointed)];
    const edge = places[Math.min(Math.max(pointed, 0), items.length - 1)];
    if (pointed < 0) return { x: Math.max(row[0].x - row[0].width / 2 - 12, 8), y: edge.y };
    if (pointed >= items.length) {
      const { x: lastX, width } = row[row.length - 1];
      return { x: Math.min(lastX + width / 2 + 16, builder.width - 12), y: edge.y };
    }
    return edge;
  });
  builder.top += FIGURE_GAP;
}

/** How many names share the busiest position. */
const countStacked = (pointers: Pointer[]) =>
  Math.max(0, ...pointers.map(({ position }) => pointers.filter((other) => other.position === position).length));

function addMarkers(
  builder: FigureContext["builder"],
  address: number,
  pointers: Pointer[],
  getPlace: (position: number) => { x: number; y: number },
): void {
  const used = new Map<number, number>();
  for (const { name, position } of pointers) {
    const level = used.get(position) ?? 0;
    used.set(position, level + 1);
    const { x, y } = getPlace(position);
    builder.markers.push({
      key: `${address}-${name}`,
      name,
      x,
      y: y + CAPTION_HEIGHT + level * MARKER_HEIGHT,
    });
  }
}
