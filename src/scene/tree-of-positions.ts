import { BEAD_SIZE, FIGURE_GAP, isInside, measureBead, PADDING, type FigureContext, type NamedView } from "./builder";
import { describeValue, readWholeNumber } from "./describe-value";
import type { SequenceView } from "./thread";

const LEVEL_HEIGHT = 62;

/** A heap: the children of position `i` are at `2i + 1` and `2i + 2`. */
export function addHeap(
  { builder, hint, read, looked, tone }: FigureContext,
  { name, view }: NamedView<SequenceView>,
): void {
  builder.addTitle(name, view.address);
  const { items } = view;
  const active = hint.active?.(read, items.length);
  const done = hint.done?.(read, items.length);
  const levelCount = Math.max(1, Math.floor(Math.log2(Math.max(items.length, 1))) + 1);
  const getPlace = (position: number) => {
    const level = Math.floor(Math.log2(position + 1));
    const count = 2 ** level;
    const offset = position + 1 - count;
    const room = builder.width - PADDING * 2;
    return {
      x: PADDING + (room * (offset + 0.5)) / count,
      y: builder.top + BEAD_SIZE / 2 + level * LEVEL_HEIGHT,
    };
  };
  const size = Math.min(BEAD_SIZE, Math.max(30, (builder.width - PADDING * 2) / 2 ** (levelCount - 1) - 6));

  items.forEach((item, position) => {
    const { x, y } = getPlace(position);
    const isCutOff = active != null && !isInside(position, active);
    if (position > 0) {
      builder.links.push({
        key: `heap-${view.address}-${position}`,
        points: [getPlace((position - 1) >> 1), { x, y }],
        kind: "edge",
        isDim: isCutOff,
      });
    }
    const text = describeValue(item);
    builder.beads.push({
      id: item.bead,
      x,
      y,
      width: Math.min(measureBead(text, size), Math.max(size, (builder.width - PADDING * 2) / 2 ** Math.floor(Math.log2(position + 1)) - 4)),
      height: size,
      text,
      tone,
      isDim: isCutOff,
      isDone: isInside(position, done),
      isLooked: looked.has(item.bead),
      origin: item.origin,
      caption: view.container === "priority_queue" ? undefined : String(position),
      description: `${name} at ${position}: ${text}${isCutOff ? ", cut off" : ""}`,
    });
  });
  if (items.length === 0) builder.addNote(`${view.address}`, "empty", PADDING, builder.top + 10);
  builder.top += (items.length === 0 ? 1 : levelCount) * LEVEL_HEIGHT + FIGURE_GAP;
}

/** Groups that are stored as "who is my parent", like in union-find. */
export function addForest(
  { builder, looked, tone }: FigureContext,
  { name, view }: NamedView<SequenceView>,
): void {
  builder.addTitle(name, view.address);
  const parents = view.items.map((item, position) => {
    const parent = readWholeNumber(item);
    return parent === null || parent < 0 || parent >= view.items.length ? position : parent;
  });
  const childrenOf = (position: number) =>
    parents.flatMap((parent, child) => (parent === position && child !== position ? [child] : []));

  const places = new Map<number, { x: number; depth: number }>();
  let nextColumn = 0;
  const visit = (position: number, depth: number): number => {
    if (places.has(position)) return places.get(position)!.x;
    places.set(position, { x: 0, depth });
    const columns = childrenOf(position).map((child) => visit(child, depth + 1));
    const x = columns.length === 0 ? nextColumn++ : (columns[0] + columns[columns.length - 1]) / 2;
    places.set(position, { x, depth });
    return x;
  };
  parents.forEach((parent, position) => {
    if (parent === position) visit(position, 0);
  });
  parents.forEach((_, position) => visit(position, 0));

  const columnWidth = Math.min(58, (builder.width - PADDING * 2) / Math.max(nextColumn, 1));
  const getPoint = (position: number) => {
    const { x, depth } = places.get(position)!;
    return { x: PADDING + columnWidth * (x + 0.5), y: builder.top + BEAD_SIZE / 2 + depth * LEVEL_HEIGHT };
  };
  view.items.forEach((item, position) => {
    const { x, y } = getPoint(position);
    const isRoot = parents[position] === position;
    if (!isRoot) {
      builder.links.push({
        key: `forest-${view.address}-${position}`,
        points: [{ x, y }, getPoint(parents[position])],
        kind: "edge",
        isDim: false,
      });
    }
    builder.beads.push({
      id: item.bead,
      x,
      y,
      width: Math.min(BEAD_SIZE, columnWidth - 4),
      height: Math.min(BEAD_SIZE, columnWidth - 4),
      text: String(position),
      tone: isRoot ? "gold" : tone,
      isDim: false,
      isDone: false,
      isLooked: looked.has(item.bead),
      origin: null,
      description: isRoot ? `${position} leads its group` : `${position} belongs to ${parents[position]}`,
    });
  });
  const depth = Math.max(0, ...[...places.values()].map((place) => place.depth));
  builder.top += depth * LEVEL_HEIGHT + BEAD_SIZE + FIGURE_GAP;
}
