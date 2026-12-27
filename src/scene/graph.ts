import type { ValueView } from "@/cpp/memory-view";
import { FIGURE_GAP, measureText, PADDING, type FigureContext, type NamedView } from "./builder";
import { describeItem, describeValue, isTruthy, readWholeNumber } from "./describe-value";
import type { SequenceView } from "./thread";

const NODE_SIZE = 40;

/** A list of neighbours for every node, drawn as the map that it describes. */
export function addGraph(
  { builder, hint, read, looked, findView }: FigureContext,
  { name, view }: NamedView<SequenceView>,
): void {
  builder.addTitle(name, view.address);
  const graph = hint.graph ?? { positions: [] };
  const count = view.items.length;
  const height = Math.min(250, builder.width * 0.62);
  const getPoint = (node: number) => {
    const angle = (node / count) * Math.PI * 2 - Math.PI / 2;
    const [x, y] = graph.positions[node] ?? [0.5 + Math.cos(angle) / 2, 0.5 + Math.sin(angle) / 2];
    return {
      x: PADDING + NODE_SIZE / 2 + x * (builder.width - PADDING * 2 - NODE_SIZE),
      y: builder.top + NODE_SIZE / 2 + y * (height - NODE_SIZE),
    };
  };
  const getItems = (variable: string | undefined) => {
    const other = variable ? findView(variable) : undefined;
    return other?.kind === "sequence" ? other.items : undefined;
  };
  const visited = getItems(graph.visited);
  const notes = getItems(graph.notes);
  const parents = getItems(graph.parents)?.map(readWholeNumber);
  const current = graph.current ? read(graph.current) : null;

  const drawn = new Set<string>();
  view.items.forEach((row, from) => {
    if (row.kind !== "sequence") return;
    row.items.forEach((item) => {
      const { to, weight } = readEdge(item);
      if (to === null || to < 0 || to >= count) return;
      const key = graph.isDirected ? `${from}-${to}` : [from, to].sort((a, b) => a - b).join("-");
      const isLooked = looked.has(item.bead) || (item.kind === "struct" && item.fields.some(({ value }) => looked.has(value.bead)));
      const existing = builder.links.find((link) => link.key === `edge-${view.address}-${key}`);
      if (drawn.has(key)) {
        if (existing && isLooked) existing.isStrong = true;
        return;
      }
      drawn.add(key);
      const isUsed = parents?.[to] === from || (!graph.isDirected && parents?.[from] === to);
      builder.links.push({
        key: `edge-${view.address}-${key}`,
        points: shorten(getPoint(from), getPoint(to), graph.isDirected ? NODE_SIZE / 2 + 3 : 0),
        kind: graph.isDirected ? "arrow" : "edge",
        isDim: !isUsed && !isLooked,
        isStrong: isUsed || isLooked,
        text: weight ?? undefined,
      });
    });
  });

  for (let node = 0; node < count; node += 1) {
    const { x, y } = getPoint(node);
    const isVisited = isTruthy(visited?.[node]);
    const title = graph.names?.[node] ?? String(node);
    const note = notes?.[node] && describeItem(notes[node]);
    builder.beads.push({
      // A node isn't a value in memory, so it borrows the address of its row.
      id: -view.items[node].address,
      x,
      y,
      width: Math.max(NODE_SIZE, measureText(title) + 16),
      height: NODE_SIZE,
      text: title,
      tone: node === current ? "gold" : isVisited ? "turquoise" : "plain",
      isDim: false,
      isDone: false,
      isLooked: looked.has(visited?.[node]?.bead ?? -1) || looked.has(notes?.[node]?.bead ?? -1),
      origin: null,
      caption: note,
      description: [`Node ${title}`, node === current && "current", isVisited && "reached", note].filter(Boolean).join(", "),
    });
  }
  builder.top += height + FIGURE_GAP + 8;
}

/** An edge is a node, or a pair of a node and a weight. */
function readEdge(view: ValueView): { to: number | null; weight: string | null } {
  if (view.kind !== "struct") return { to: readWholeNumber(view), weight: null };
  const [to, weight] = view.fields;
  return { to: readWholeNumber(to?.value), weight: weight ? describeValue(weight.value) : null };
}

function shorten(from: { x: number; y: number }, to: { x: number; y: number }, distance: number) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const share = distance / length;
  return [from, { x: to.x - (to.x - from.x) * share, y: to.y - (to.y - from.y) * share }];
}
