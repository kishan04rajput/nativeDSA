import type { GraphHint, Hints } from "@/scene/hints";
import type { Lesson } from "../types";

const POSITIONS: GraphHint["positions"] = [[0, 0.5], [0.4, 0], [0.4, 1], [1, 0], [1, 1]];

const createHints = (graph: Omit<GraphHint, "positions">): Hints => ({
  graph: { drawing: "graph", graph: { positions: POSITIONS, ...graph } },
});

/** Every road is in the list of both of its ends, as a node and a length. */
const ROADS = `vector<vector<pair<int, int>>> graph = {
  {{1, 4}, {2, 1}},
  {{0, 4}, {2, 2}, {3, 5}},
  {{0, 1}, {1, 2}, {4, 8}},
  {{1, 5}, {4, 3}},
  {{2, 8}, {3, 3}}
};`;

export const PATHS_LESSONS: Lesson[] = [
  {
    slug: "prim",
    title: "Prim's algorithm",
    summary: "Grow a cheap network, one edge at a time.",
    track: "Shortest and cheapest paths",
    setup: ROADS,
    hints: createHints({ visited: "inside", current: "node" }),
    steps: [
      {
        story: "Five villages need a power line. The numbers say what each line costs. All of them should be connected, for as little money as possible. That is a minimum spanning tree. Prim starts in one village and always adds the cheapest line that leads to a new one.",
        task: "Create a `vector<bool>` called `inside` with 5 times `false`.",
        solution: "vector<bool> inside(5, false);",
        check: "cout << inside.size() << inside[0];",
        outcome: "It marks the villages that already have power.",
      },
      {
        story: "A `priority_queue` always hands out the cheapest line. A `pair` is compared by its `first`, so the cost comes first, and then the village.",
        task: "Create `priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> lines;` and push `{0, 0}`.",
        solution: "priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> lines;\nlines.push({0, 0});",
        check: "cout << lines.size() << lines.top().first;",
        outcome: "Village 0 costs nothing, because you start there.",
      },
      {
        story: "Take the cheapest line. If its village already has power, forget it. Otherwise, connect the village, and add all lines that start there.",
        task: "Create `int total = 0;` and write the loop.",
        solution: "int total = 0;\nwhile (!lines.empty()) {\n  auto [cost, node] = lines.top();\n  lines.pop();\n  if (inside[node]) continue;\n  inside[node] = true;\n  total += cost;\n  for (auto [next, price] : graph[node]) {\n    if (!inside[next]) lines.push({price, next});\n  }\n}",
        check: "cout << total; for (bool mark : inside) cout << mark;",
        outcome: "11: the lines with 1, 2, 5 and 3. Five villages need exactly four lines.",
      },
      {
        story: "The same as a function.",
        task: "Finish `int cheapestNetwork(graph)`.",
        starter: "int cheapestNetwork(vector<vector<pair<int, int>>>& graph) {\n  vector<bool> inside(graph.size(), false);\n  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> lines;\n  lines.push({0, 0});\n  int total = 0;\n\n  return total;\n}",
        solution: "int cheapestNetwork(vector<vector<pair<int, int>>>& graph) {\n  vector<bool> inside(graph.size(), false);\n  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> lines;\n  lines.push({0, 0});\n  int total = 0;\n  while (!lines.empty()) {\n    auto [cost, node] = lines.top();\n    lines.pop();\n    if (inside[node]) continue;\n    inside[node] = true;\n    total += cost;\n    for (auto [next, price] : graph[node]) {\n      if (!inside[next]) lines.push({price, next});\n    }\n  }\n  return total;\n}",
        check: "vector<vector<pair<int, int>>> triangle = {{{1, 5}, {2, 1}}, {{0, 5}, {2, 2}}, {{0, 1}, {1, 2}}}; cout << cheapestNetwork(graph) << ' ' << cheapestNetwork(triangle);",
        outcome: "It is greedy, and it still always finds the cheapest network.",
      },
    ],
    cost: {
      time: "O(e log e)",
      space: "O(e)",
      reason: "Each of the e edges goes into the heap at most twice, and each time costs O(log e).",
    },
    takeaways: [
      { code: "lines.push({price, next});", meaning: "The price comes first, because it decides." },
      { code: "if (inside[node]) continue;", meaning: "Somebody else connected it already." },
    ],
  },
  {
    slug: "kruskal",
    title: "Kruskal and union-find",
    summary: "Take the cheapest edges, but never close a circle.",
    track: "Shortest and cheapest paths",
    setup: `struct Edge {
  int cost;
  int from;
  int to;
};
vector<Edge> edges = {{4, 0, 1}, {1, 0, 2}, {2, 1, 2}, {5, 1, 3}, {8, 2, 4}, {3, 3, 4}};
vector<int> parent = {0, 1, 2, 3, 4};`,
    hints: { parent: { drawing: "forest" } },
    steps: [
      {
        story: "These are the same five villages, but as a list of lines: cost, from, to. Kruskal doesn't grow from one village. It simply takes the cheapest line that is left.",
        task: "Sort `edges` by `cost` with a lambda.",
        solution: "sort(edges.begin(), edges.end(), [](Edge a, Edge b) { return a.cost < b.cost; });",
        check: "for (Edge edge : edges) cout << edge.cost;",
        outcome: "The line with 1 is first. But a line is useless when both villages are already connected in some other way.",
      },
      {
        story: "So you need to know quickly who belongs together. Every village points to a parent. Whoever is their own parent leads the group. At first, everybody leads a group of one.",
        task: "Write `int findLeader(parent, node)`. Follow the parents until somebody is their own parent.",
        starter: "int findLeader(vector<int>& parent, int node) {\n\n}",
        solution: "int findLeader(vector<int>& parent, int node) {\n  while (parent[node] != node) {\n    parent[node] = parent[parent[node]];\n    node = parent[node];\n  }\n  return node;\n}",
        check: "vector<int> chain = {0, 0, 1, 2, 4}; cout << findLeader(chain, 3) << findLeader(chain, 0) << findLeader(chain, 4);",
        outcome: "Two villages are connected if they have the same leader. The answer also lets every village on the way point higher up, which keeps the next search short.",
      },
      {
        story: "To join two groups, one leader gets the other one as parent. Try it with the first line, which connects 0 and 2.",
        task: "Set `parent[findLeader(parent, 0)]` to `findLeader(parent, 2)`.",
        solution: "parent[findLeader(parent, 0)] = findLeader(parent, 2);",
        check: "cout << (findLeader(parent, 0) == findLeader(parent, 2)) << (findLeader(parent, 0) == findLeader(parent, 1));",
        outcome: "0 and 2 are one group now. This is called union-find.",
      },
      {
        story: "Now go through all lines. Skip a line when both ends have the same leader, because it would close a circle.",
        task: "Finish `int connectAll(edges, parent)`, which returns the total cost.",
        starter: "int connectAll(vector<Edge>& edges, vector<int>& parent) {\n  int total = 0;\n  for (Edge edge : edges) {\n    int a = findLeader(parent, edge.from);\n    int b = findLeader(parent, edge.to);\n\n  }\n  return total;\n}",
        solution: "int connectAll(vector<Edge>& edges, vector<int>& parent) {\n  int total = 0;\n  for (Edge edge : edges) {\n    int a = findLeader(parent, edge.from);\n    int b = findLeader(parent, edge.to);\n    if (a == b) continue;\n    parent[a] = b;\n    total += edge.cost;\n  }\n  return total;\n}",
        check: "vector<int> alone = {0, 1, 2, 3, 4}; cout << connectAll(edges, alone) << connectAll(edges, alone);",
        outcome: "The second call returns 0, because everybody is connected already.",
      },
      {
        story: "Start again with five separate villages.",
        task: "Set `parent` to `{0, 1, 2, 3, 4}`, and create an `int` called `total` with `connectAll(edges, parent)`.",
        solution: "parent = {0, 1, 2, 3, 4};\nint total = connectAll(edges, parent);",
        check: "cout << total;",
        outcome: "11, the same as with Prim. The lines with 4 and 8 were skipped.",
      },
    ],
    cost: {
      time: "O(e log e)",
      space: "O(n)",
      reason: "Sorting the edges takes the most time. Finding a leader is nearly O(1), if the smaller group always joins the bigger one and paths get shorter on the way.",
    },
    takeaways: [
      { code: "parent[node] != node", meaning: "Not the leader yet." },
      { code: "if (a == b) continue;", meaning: "This line would close a circle." },
      { code: "parent[a] = b;", meaning: "Two groups become one." },
    ],
  },
  {
    slug: "dijkstra",
    title: "Dijkstra's algorithm",
    summary: "The shortest way to everywhere, nearest places first.",
    track: "Shortest and cheapest paths",
    setup: ROADS,
    hints: createHints({ notes: "distance", current: "node" }),
    steps: [
      {
        story: "Now the numbers are kilometres, and you want the shortest way from 0 to every other place. Counting edges isn't enough any more: from 0 to 1, the detour over 2 is shorter. At first, you know nothing.",
        task: "Create a `vector<int>` called `distance` with 5 times `INT_MAX`, and set `distance[0]` to 0.",
        solution: "vector<int> distance(5, INT_MAX);\ndistance[0] = 0;",
        check: "cout << distance[0] << ' ' << distance[4];",
        outcome: "`INT_MAX` is the biggest `int`. In the drawing, it is shown as ∞.",
      },
      {
        story: "The nearest place that you haven't left yet is certain. Every other way to it would lead through a place that is further away. A heap finds it quickly.",
        task: "Create `priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> nearest;` and push `{0, 0}`: distance 0, place 0.",
        solution: "priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> nearest;\nnearest.push({0, 0});",
        check: "cout << nearest.size() << nearest.top().second;",
        outcome: "The distance comes first in the pair, because it decides the order.",
      },
      {
        story: "Take the nearest place. For each road that leaves it, check if this way is shorter than what you knew before. If so, write it down.",
        task: "Write the loop. Skip a place when `far` is bigger than `distance[node]`, because then a shorter way was found in the meantime.",
        solution: "while (!nearest.empty()) {\n  auto [far, node] = nearest.top();\n  nearest.pop();\n  if (far > distance[node]) continue;\n  for (auto [next, length] : graph[node]) {\n    if (far + length < distance[next]) {\n      distance[next] = far + length;\n      nearest.push({distance[next], next});\n    }\n  }\n}",
        check: "for (int value : distance) cout << value << ' ';",
        outcome: "Place 1 is 3 away, over 2, instead of 4 on the direct road.",
      },
      {
        story: "The same for any start.",
        task: "Finish `vector<int> shortest(graph, start)`.",
        starter: "vector<int> shortest(vector<vector<pair<int, int>>>& graph, int start) {\n  vector<int> distance(graph.size(), INT_MAX);\n  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> nearest;\n  distance[start] = 0;\n  nearest.push({0, start});\n\n  return distance;\n}",
        solution: "vector<int> shortest(vector<vector<pair<int, int>>>& graph, int start) {\n  vector<int> distance(graph.size(), INT_MAX);\n  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> nearest;\n  distance[start] = 0;\n  nearest.push({0, start});\n  while (!nearest.empty()) {\n    auto [far, node] = nearest.top();\n    nearest.pop();\n    if (far > distance[node]) continue;\n    for (auto [next, length] : graph[node]) {\n      if (far + length < distance[next]) {\n        distance[next] = far + length;\n        nearest.push({distance[next], next});\n      }\n    }\n  }\n  return distance;\n}",
        check: "for (int value : shortest(graph, 0)) cout << value << ' '; for (int value : shortest(graph, 4)) cout << value << ' ';",
        outcome: "Navigation apps build on this idea. It needs lengths that aren't negative.",
      },
    ],
    cost: {
      time: "O(e log e)",
      space: "O(n + e)",
      reason: "Each edge can push one entry onto the heap, and each push or pop costs O(log e).",
    },
    takeaways: [
      { code: "far + length < distance[next]", meaning: "Is this way shorter?" },
      { code: "if (far > distance[node]) continue;", meaning: "An old entry. A better one came first." },
    ],
  },
  {
    slug: "bellman-ford",
    title: "Bellman-Ford",
    summary: "Shortest ways, even when some edges are negative.",
    track: "Shortest and cheapest paths",
    setup: `struct Edge {
  int from;
  int to;
  int length;
};
vector<Edge> edges = {{2, 3, 2}, {1, 2, -3}, {0, 2, 3}, {0, 1, 4}};
vector<int> distance = {0, 1000, 1000, 1000};`,
    steps: [
      {
        story: "Some edges give something back, like a downhill road that charges an electric car. Such an edge has a negative number, and Dijkstra can't handle that. Bellman-Ford is simpler: go through all edges, and improve what you can. 1000 stands for “not reached yet”.",
        task: "For each `edge`: if `distance[edge.from] + edge.length` is less than `distance[edge.to]`, write the smaller number into `distance[edge.to]`.",
        solution: "for (Edge edge : edges) {\n  if (distance[edge.from] + edge.length < distance[edge.to]) {\n    distance[edge.to] = distance[edge.from] + edge.length;\n  }\n}",
        check: "for (int value : distance) cout << value << ' ';",
        outcome: "Places 1 and 2 have a number now, but place 3 is still at 1000. One round wasn't enough, because the edges came in an unlucky order.",
      },
      {
        story: "The longest way without a circle has one edge less than there are places. So three rounds are always enough for four places.",
        task: "Write `vector<int> improve(edges, count, start)`. It repeats the round `count - 1` times, and leaves out places that aren't reached yet.",
        starter: "vector<int> improve(vector<Edge>& edges, int count, int start) {\n  vector<int> distance(count, INT_MAX);\n  distance[start] = 0;\n  for (int round = 1; round < count; round++) {\n    for (Edge edge : edges) {\n      if (distance[edge.from] == INT_MAX) continue;\n\n    }\n  }\n  return distance;\n}",
        solution: "vector<int> improve(vector<Edge>& edges, int count, int start) {\n  vector<int> distance(count, INT_MAX);\n  distance[start] = 0;\n  for (int round = 1; round < count; round++) {\n    for (Edge edge : edges) {\n      if (distance[edge.from] == INT_MAX) continue;\n      int length = distance[edge.from] + edge.length;\n      distance[edge.to] = min(distance[edge.to], length);\n    }\n  }\n  return distance;\n}",
        check: "for (int start = 0; start < 2; start++) for (int value : improve(edges, 4, start)) cout << value << ' ';",
        outcome: "Without the check for `INT_MAX`, adding to it would overflow.",
      },
      {
        story: "Watch the numbers get smaller with every round.",
        task: "Create a `vector<int>` called `best` with `improve(edges, 4, 0)`.",
        solution: "vector<int> best = improve(edges, 4, 0);",
        check: "for (int value : best) cout << value << ' ';",
        outcome: "Place 2 costs 1, because 4 - 3 is less than the direct 3.",
      },
      {
        story: "What if a circle has a negative sum? Then every trip around it makes the way shorter, and there is no shortest one. You notice that when one more round still improves something.",
        task: "Write `bool hasEndlessCircle(edges, distance)`. It returns `true` if any edge could still improve a distance.",
        starter: "bool hasEndlessCircle(vector<Edge>& edges, vector<int>& distance) {\n\n  return false;\n}",
        solution: "bool hasEndlessCircle(vector<Edge>& edges, vector<int>& distance) {\n  for (Edge edge : edges) {\n    if (distance[edge.from] == INT_MAX) continue;\n    if (distance[edge.from] + edge.length < distance[edge.to]) return true;\n  }\n  return false;\n}",
        check: "vector<Edge> circle = {{0, 1, 1}, {1, 2, -4}, {2, 0, 2}}; vector<int> after = improve(circle, 3, 0); cout << hasEndlessCircle(edges, best) << hasEndlessCircle(circle, after);",
        outcome: "Dijkstra would give a wrong answer there without noticing.",
      },
    ],
    cost: {
      time: "O(n · e)",
      space: "O(n)",
      reason: "n - 1 rounds through all e edges. That is slower than Dijkstra, but it works with negative edges.",
    },
    takeaways: [
      { code: "for (int round = 1; round < count; round++)", meaning: "One round less than there are places." },
      { code: "distance[edge.from] + edge.length", meaning: "The way over this edge." },
    ],
  },
  {
    slug: "floyd-warshall",
    title: "Floyd-Warshall",
    summary: "All shortest ways at once, in five short lines.",
    track: "Shortest and cheapest paths",
    setup: "const int FAR = 999;\nvector<vector<int>> ways = {{0, 3, FAR, 7}, {8, 0, 2, FAR}, {5, FAR, 0, 1}, {2, FAR, FAR, 0}};",
    hints: { ways: { drawing: "grid" } },
    steps: [
      {
        story: "The row says where you start, and the column says where you go. 999 means that there is no direct way. From 1 to 0 it takes 8. What if you go over 2?",
        task: "Create an `int` called `over` with `ways[1][2] + ways[2][0]`.",
        solution: "int over = ways[1][2] + ways[2][0];",
        check: "cout << over;",
        outcome: "7 is shorter than 8.",
      },
      {
        story: "So the question is always the same: is the way over `stop` shorter? First try it for one stop.",
        task: "For `stop` 0, go through all `from` and `to`, and set `ways[from][to]` to the smaller one of itself and `ways[from][0] + ways[0][to]`.",
        solution: "for (int from = 0; from < 4; from++) {\n  for (int to = 0; to < 4; to++) {\n    ways[from][to] = min(ways[from][to], ways[from][0] + ways[0][to]);\n  }\n}",
        check: "for (auto& row : ways) for (int value : row) cout << value << ' ';",
        outcome: "Now every number is the shortest way that may stop at 0. From 3 to 1 there is a way at last.",
      },
      {
        story: "Allow one more stop after the other. When all of them are allowed, the table has all the answers.",
        task: "Write `connect(ways)`. The loop over `stop` has to be the outer one.",
        starter: "void connect(vector<vector<int>>& ways) {\n  int n = ways.size();\n  for (int stop = 0; stop < n; stop++) {\n\n  }\n}",
        solution: "void connect(vector<vector<int>>& ways) {\n  int n = ways.size();\n  for (int stop = 0; stop < n; stop++) {\n    for (int from = 0; from < n; from++) {\n      for (int to = 0; to < n; to++) {\n        ways[from][to] = min(ways[from][to], ways[from][stop] + ways[stop][to]);\n      }\n    }\n  }\n}",
        check: "vector<vector<int>> test = {{0, FAR, FAR, 1}, {FAR, 0, FAR, FAR}, {FAR, 1, 0, FAR}, {FAR, FAR, 1, 0}}; connect(test); for (int value : test[0]) cout << value << ' '; vector<vector<int>> copy = ways; connect(copy); for (auto& row : copy) for (int value : row) cout << value << ' ';",
        outcome: "If `stop` were an inner loop, some ways would be checked before their parts are ready.",
      },
      {
        story: "Now with all four stops.",
        task: "Call `connect` with `ways`.",
        solution: "connect(ways);",
        check: "for (auto& row : ways) for (int value : row) cout << value << ' ';",
        outcome: "No 999 is left. You can get from everywhere to everywhere.",
      },
    ],
    cost: {
      time: "O(n³)",
      space: "O(1)",
      reason: "Three loops of n inside each other. The table itself has n² numbers. It pays off when you need the ways between all pairs.",
    },
    takeaways: [
      { code: "ways[from][stop] + ways[stop][to]", meaning: "The way with one more stop." },
      { code: "for (int stop = 0; …)", meaning: "The outer loop, always." },
    ],
  },
];
