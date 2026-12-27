import type { MemoryView, ValueView } from "@/cpp/memory-view";
import { BEAD_SIZE, FIGURE_GAP, measureBead, PADDING, type FigureContext } from "./builder";
import { describeValue } from "./describe-value";

export type StructView = Extract<ValueView, { kind: "struct" }>;
type PlaceView = Extract<ValueView, { kind: "place" }>;
type Node = { view: StructView; links: { name: string; target: number }[]; linkNames: string[] };

const LEVEL_HEIGHT = 66;
const ARROW_LENGTH = 30;

const isPointer = (view: ValueView): view is PlaceView => view.kind === "place" && view.isPointer;

/** Objects that point to each other: a chain when they have one link, a tree when they have more. */
export function addNodes(
  context: FigureContext,
  { heap, frames }: MemoryView,
  /** Pointer variables, written below the node they point to. */
  pointers: { name: string; target: number }[],
): void {
  // An object can also live in a plain variable, as long as something points to it.
  const variables = frames.flatMap((frame) => frame.variables.map(({ value }) => value));
  const structs = [...heap, ...variables].filter(
    (view, index, all): view is StructView =>
      view.kind === "struct" &&
      view.fields.some(({ value }) => isPointer(value)) &&
      all.findIndex(({ address }) => address === view.address) === index,
  );
  if (structs.length === 0) return;

  const nodes = new Map<number, Node>();
  for (const view of structs) {
    const pointing = view.fields.filter(({ value }) => isPointer(value));
    nodes.set(view.address, {
      view,
      linkNames: pointing.map(({ name }) => name),
      links: pointing.flatMap(({ name, value }) =>
        isPointer(value) && value.target !== null ? [{ name, target: value.target }] : [],
      ),
    });
  }
  for (const node of nodes.values()) node.links = node.links.filter(({ target }) => nodes.has(target));

  const isTree = structs.some(({ address }) => {
    const { linkNames } = nodes.get(address)!;
    return linkNames.includes("left") && linkNames.includes("right");
  });
  context.builder.addTitle(`${structs[0].name} objects`, 0);
  if (isTree) addTrees(context, nodes, pointers);
  else addChains(context, nodes, pointers);
  context.builder.top += FIGURE_GAP;
}

function addNode(
  { builder, looked }: FigureContext,
  { view }: Node,
  x: number,
  y: number,
  width: number,
  names: string[],
): void {
  const text = describeValue(view);
  const isLooked = looked.has(view.bead) || view.fields.some(({ value }) => looked.has(value.bead));
  builder.beads.push({
    id: view.bead,
    x,
    y,
    width,
    height: BEAD_SIZE,
    text,
    tone: names.length > 0 ? "gold" : "turquoise",
    isDim: false,
    isDone: false,
    isLooked,
    origin: view.origin,
    description: `${view.name} ${text}${names.length > 0 ? `, ${names.join(" and ")} points here` : ""}`,
  });
  names.forEach((name, level) => {
    builder.markers.push({ key: `node-${name}`, name, x, y: y + BEAD_SIZE / 2 + 2 + level * 20 });
  });
}

/** Starts with the nodes that nothing points to, so a chain reads from its head. */
function findStarts(nodes: Map<number, Node>, linkName?: string): number[] {
  const targets = new Set(
    [...nodes.values()].flatMap(({ links }) =>
      links.filter(({ name }) => !linkName || name === linkName).map(({ target }) => target),
    ),
  );
  return [...nodes.keys()].filter((address) => !targets.has(address));
}

const getNames = (pointers: { name: string; target: number }[], address: number) => [
  ...new Set(pointers.filter(({ target }) => target === address).map(({ name }) => name)),
];

function addChains(
  context: FigureContext,
  nodes: Map<number, Node>,
  pointers: { name: string; target: number }[],
): void {
  const { builder } = context;
  // A second link, like `previous`, is drawn as well but doesn't decide the order.
  const mainLink = [...nodes.values()][0].linkNames.find((name) => /next|link/i.test(name)) ??
    [...nodes.values()][0].linkNames[0];
  const placed = new Map<number, { x: number; y: number; width: number }>();
  const bottomMargin = 26 + 20 * Math.max(1, ...[...nodes.keys()].map((address) => getNames(pointers, address).length));

  let x = PADDING;
  let y = builder.top + BEAD_SIZE / 2;
  const startLine = () => {
    x = PADDING;
    y += BEAD_SIZE + bottomMargin;
  };
  // What is left after the heads only contains circles.
  for (const start of [...findStarts(nodes, mainLink), ...nodes.keys()]) {
    if (placed.has(start)) continue;
    if (x > PADDING) startLine();
    for (let address: number | undefined = start; address !== undefined && !placed.has(address); ) {
      const node: Node = nodes.get(address)!;
      const width = measureBead(describeValue(node.view), BEAD_SIZE);
      if (x + width > builder.width - PADDING && x > PADDING) startLine();
      placed.set(address, { x: x + width / 2, y, width });
      addNode(context, node, x + width / 2, y, width, getNames(pointers, address));
      x += width + ARROW_LENGTH;
      address = node.links.find(({ name }) => name === mainLink)?.target;
    }
  }

  for (const [address, { links }] of nodes) {
    const from = placed.get(address)!;
    for (const { name, target } of links) {
      const to = placed.get(target)!;
      const isNeighbour = name === mainLink && to.y === from.y && to.x > from.x && to.x - from.x < (from.width + to.width) / 2 + ARROW_LENGTH + 2;
      const arch = Math.min(from.y, to.y) - BEAD_SIZE / 2 - (name === mainLink ? 14 : 7);
      builder.links.push({
        key: `link-${address}-${name}`,
        points: isNeighbour
          ? [{ x: from.x + from.width / 2, y: from.y }, { x: to.x - to.width / 2 - 3, y: to.y }]
          : to.y === from.y
            ? [
                { x: from.x, y: from.y - BEAD_SIZE / 2 },
                { x: from.x, y: arch },
                { x: to.x, y: arch },
                { x: to.x, y: to.y - BEAD_SIZE / 2 - 3 },
              ]
            : [
                { x: from.x, y: from.y + (to.y > from.y ? BEAD_SIZE / 2 : -BEAD_SIZE / 2) },
                { x: to.x, y: to.y + (to.y > from.y ? -BEAD_SIZE / 2 - 3 : BEAD_SIZE / 2 + 3) },
              ],
        kind: "arrow",
        isDim: name !== mainLink,
      });
    }
  }
  builder.top = y + BEAD_SIZE / 2 + bottomMargin - 16;
}

function addTrees(
  context: FigureContext,
  nodes: Map<number, Node>,
  pointers: { name: string; target: number }[],
): void {
  const { builder } = context;
  const seen = new Set<number>();
  const columns = new Map<number, { column: number; depth: number }>();
  let nextColumn = 0;
  let deepest = 0;

  /** Everything on the left gets a smaller column than everything on the right. */
  const visit = (address: number, depth: number) => {
    if (seen.has(address)) return;
    seen.add(address);
    const { links } = nodes.get(address)!;
    const left = links.find(({ name }) => name === "left");
    if (left) visit(left.target, depth + 1);
    columns.set(address, { column: nextColumn++, depth });
    deepest = Math.max(deepest, depth);
    const right = links.find(({ name }) => name === "right");
    if (right) visit(right.target, depth + 1);
  };
  const childNames = ["left", "right"];
  const children = new Set(
    [...nodes.values()].flatMap(({ links }) =>
      links.filter(({ name }) => childNames.includes(name)).map(({ target }) => target),
    ),
  );
  for (const start of [...nodes.keys()].filter((address) => !children.has(address))) visit(start, 0);
  for (const address of nodes.keys()) visit(address, 0);

  const widths = [...nodes.values()].map(({ view }) => measureBead(describeValue(view), BEAD_SIZE));
  const widest = Math.max(...widths);
  const room = builder.width - PADDING * 2 - widest;
  const columnWidth = nextColumn > 1 ? Math.min(widest + 10, Math.max(room / (nextColumn - 1), 30)) : 0;
  const start = Math.max(PADDING, (builder.width - columnWidth * (nextColumn - 1) - widest) / 2) + widest / 2;
  const mostNames = Math.max(0, ...[...nodes.keys()].map((address) => getNames(pointers, address).length));
  const levelHeight = LEVEL_HEIGHT + Math.max(0, mostNames - 1) * 18;
  const getPlace = (address: number) => {
    const { column, depth } = columns.get(address)!;
    return { x: start + column * columnWidth, y: builder.top + BEAD_SIZE / 2 + depth * levelHeight };
  };

  for (const [address, node] of nodes) {
    const from = getPlace(address);
    for (const { name, target } of node.links.filter((link) => childNames.includes(link.name))) {
      builder.links.push({
        key: `link-${address}-${name}`,
        points: [from, getPlace(target)],
        kind: "edge",
        isDim: false,
      });
    }
    addNode(context, node, from.x, from.y, measureBead(describeValue(node.view), BEAD_SIZE), getNames(pointers, address));
  }
  builder.top += deepest * levelHeight + BEAD_SIZE + 4 + mostNames * 20;
}
