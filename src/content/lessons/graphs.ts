import type { GraphHint, Hints } from "@/scene/hints";
import type { Lesson } from "../types";

const POSITIONS: GraphHint["positions"] = [[0, 0.5], [0.3, 0], [0.3, 1], [0.65, 0], [0.65, 1], [1, 0.5]];

const createHints = (graph: Omit<GraphHint, "positions">, positions = POSITIONS): Hints => ({
  graph: { drawing: "graph", graph: { positions, ...graph } },
});

const GRAPH = "vector<vector<int>> graph = {{1, 2}, {0, 3}, {0, 4}, {1, 5}, {2, 5}, {3, 4}};";

export const GRAPHS_LESSONS: Lesson[] = [
  {
    slug: "breadth-first-search",
    title: "Breadth-first search",
    summary: "Explore a graph in waves, nearest first.",
    track: "Graphs",
    setup: GRAPH,
    hints: createHints({ visited: "visited", notes: "distance", current: "node" }),
    steps: [
      {
        story: "A graph is a set of nodes and the edges between them, like cities and roads. `graph[0]` is the list of neighbours of node 0. How far is each node from node 0? Prepare a thread for the answers.",
        task: "Create a `vector<int>` called `distance` with 6 beads that are all -1, and set `distance[0]` to 0.",
        solution: "vector<int> distance(6, -1);\ndistance[0] = 0;",
        check: "for (int value : distance) cout << value << ' ';",
        outcome: "-1 means “not reached yet”. The numbers also appear below the nodes.",
      },
      {
        story: "A queue holds the nodes whose neighbours you still have to look at. The first one in is the first one out, so near nodes come before far ones.",
        task: "Create a `queue<int>` called `line`, and push 0.",
        solution: "queue<int> line;\nline.push(0);",
        check: "cout << line.front() << line.size();",
        outcome: "Node 0 is the first wave.",
      },
      {
        story: "Take a node from the queue. Each neighbour that you haven't reached yet is one step further away, and joins the queue.",
        task: "Write the loop. Call the node `node` and each neighbour `next`.",
        solution: "while (!line.empty()) {\n  int node = line.front();\n  line.pop();\n  for (int next : graph[node]) {\n    if (distance[next] == -1) {\n      distance[next] = distance[node] + 1;\n      line.push(next);\n    }\n  }\n}",
        check: "for (int value : distance) cout << value << ' ';",
        outcome: "Node 5 is 3 steps away. These are always the shortest ways, as long as every edge counts the same.",
      },
      {
        story: "As a function, it can start anywhere.",
        task: "Write `vector<int> explore(graph, start)`, which returns the distances.",
        starter: "vector<int> explore(vector<vector<int>>& graph, int start) {\n  vector<int> distance(graph.size(), -1);\n  queue<int> line;\n  distance[start] = 0;\n  line.push(start);\n\n  return distance;\n}",
        solution: "vector<int> explore(vector<vector<int>>& graph, int start) {\n  vector<int> distance(graph.size(), -1);\n  queue<int> line;\n  distance[start] = 0;\n  line.push(start);\n  while (!line.empty()) {\n    int node = line.front();\n    line.pop();\n    for (int next : graph[node]) {\n      if (distance[next] == -1) {\n        distance[next] = distance[node] + 1;\n        line.push(next);\n      }\n    }\n  }\n  return distance;\n}",
        check: "vector<vector<int>> split = {{1}, {0}, {}}; for (int value : explore(graph, 3)) cout << value << ' '; for (int value : explore(split, 0)) cout << value << ' ';",
        outcome: "A node that can't be reached keeps its -1.",
      },
    ],
    cost: {
      time: "O(n + e)",
      space: "O(n)",
      reason: "n is the number of nodes and e is the number of edges. Every node joins the queue once, and every edge is looked at from both sides.",
    },
    takeaways: [
      { code: "queue<int> line;", meaning: "First in, first out makes the waves." },
      { code: "distance[next] = distance[node] + 1;", meaning: "One step further." },
    ],
  },
  {
    slug: "depth-first-search",
    title: "Depth-first search",
    summary: "Follow one path to its end before you try another.",
    track: "Graphs",
    setup: `${GRAPH}\nvector<bool> visited(6, false);\nvector<int> order;`,
    hints: createHints({ visited: "visited", current: "node" }),
    steps: [
      {
        story: "Imagine a maze. You go on as far as you can. At a dead end, you go back to the last crossing. Marks on the floor keep you from walking in circles.",
        task: "Write `explore(graph, node, visited, order)`. Mark the node, add it to `order`, and call the function for each neighbour that has no mark.",
        starter: "void explore(vector<vector<int>>& graph, int node,\n             vector<bool>& visited, vector<int>& order) {\n\n}",
        solution: "void explore(vector<vector<int>>& graph, int node,\n             vector<bool>& visited, vector<int>& order) {\n  visited[node] = true;\n  order.push_back(node);\n  for (int next : graph[node]) {\n    if (!visited[next]) explore(graph, next, visited, order);\n  }\n}",
        check: "vector<bool> marks(6, false); vector<int> path; explore(graph, 2, marks, path); for (int node : path) cout << node;",
        outcome: "Going back happens by itself, whenever a call ends.",
      },
      {
        story: "The line at the top shows the way back to the start.",
        task: "Explore the graph from node 0.",
        solution: "explore(graph, 0, visited, order);",
        check: "for (int node : order) cout << node;",
        outcome: "0, 1, 3, 5, 4, 2: once around the whole graph. Breadth-first search would have visited 1 and 2 first.",
      },
      {
        story: "Some graphs have several parts with no way between them. If you start a new search at every node without a mark, the number of searches is the number of parts.",
        task: "Write `int countParts(graph)`.",
        starter: "int countParts(vector<vector<int>>& graph) {\n  vector<bool> visited(graph.size(), false);\n  vector<int> order;\n  int parts = 0;\n\n  return parts;\n}",
        solution: "int countParts(vector<vector<int>>& graph) {\n  vector<bool> visited(graph.size(), false);\n  vector<int> order;\n  int parts = 0;\n  for (int node = 0; node < (int)graph.size(); node++) {\n    if (!visited[node]) {\n      parts++;\n      explore(graph, node, visited, order);\n    }\n  }\n  return parts;\n}",
        check: "vector<vector<int>> three = {{1}, {0}, {}, {4}, {3}}, none; cout << countParts(graph) << countParts(three) << countParts(none);",
        outcome: "You can find islands on a map or groups of friends in the same way.",
      },
    ],
    cost: {
      time: "O(n + e)",
      space: "O(n)",
      reason: "Every node is visited once, and every edge is looked at from both sides. In the worst case, all nodes are on one long path, with an open call for each of them.",
    },
    takeaways: [
      { code: "visited[node] = true;", meaning: "Mark it first, so you never come back." },
      { code: "if (!visited[next]) explore(…)", meaning: "Go deeper before you go wider." },
    ],
  },
  {
    slug: "topological-sort",
    title: "Topological sort",
    summary: "Put tasks in an order that respects what comes first.",
    track: "Graphs",
    setup: "vector<vector<int>> graph = {{1, 2}, {3}, {3, 4}, {5}, {5}, {}};",
    hints: createHints({ isDirected: true, notes: "waiting", current: "node" }),
    steps: [
      {
        story: "The arrows say what has to be done first: 0 before 1 and 2, and so on. Which task can you start with? One that no arrow points to. So count the arrows that point to each node.",
        task: "Create a `vector<int>` called `waiting` with 6 zeros. For every node, add 1 for each node it points to.",
        solution: "vector<int> waiting(6, 0);\nfor (auto& targets : graph) {\n  for (int next : targets) waiting[next]++;\n}",
        check: "for (int count : waiting) cout << count;",
        outcome: "Only node 0 waits for nothing.",
      },
      {
        story: "Tasks that are ready go into a queue.",
        task: "Create a `queue<int>` called `ready`, and push every node with `waiting[node] == 0`.",
        solution: "queue<int> ready;\nfor (int node = 0; node < 6; node++) {\n  if (waiting[node] == 0) ready.push(node);\n}",
        check: "cout << ready.size() << ready.front();",
        outcome: "There can be more than one. Then the order between them doesn't matter.",
      },
      {
        story: "Do a task. Everything that waited for it now waits for one thing less. If nothing is left to wait for, it is ready.",
        task: "Create a `vector<int>` called `order`, and write the loop that empties the queue.",
        solution: "vector<int> order;\nwhile (!ready.empty()) {\n  int node = ready.front();\n  ready.pop();\n  order.push_back(node);\n  for (int next : graph[node]) {\n    waiting[next]--;\n    if (waiting[next] == 0) ready.push(next);\n  }\n}",
        check: "for (int node : order) cout << node;",
        outcome: "0, 1, 2, 3, 4, 5. Every arrow goes from left to right in this list.",
      },
      {
        story: "If the arrows form a circle, everybody in it waits for somebody else, and nobody ever gets ready. So the list stays too short, and you know that there is no order.",
        task: "Write `bool hasOrder(graph)`. It returns whether all nodes could be done.",
        starter: "bool hasOrder(vector<vector<int>>& graph) {\n  vector<int> waiting(graph.size(), 0);\n  for (auto& targets : graph) {\n    for (int next : targets) waiting[next]++;\n  }\n  queue<int> ready;\n  int done = 0;\n\n  return done == (int)graph.size();\n}",
        solution: "bool hasOrder(vector<vector<int>>& graph) {\n  vector<int> waiting(graph.size(), 0);\n  for (auto& targets : graph) {\n    for (int next : targets) waiting[next]++;\n  }\n  queue<int> ready;\n  int done = 0;\n  for (int node = 0; node < (int)graph.size(); node++) {\n    if (waiting[node] == 0) ready.push(node);\n  }\n  while (!ready.empty()) {\n    int node = ready.front();\n    ready.pop();\n    done++;\n    for (int next : graph[node]) {\n      waiting[next]--;\n      if (waiting[next] == 0) ready.push(next);\n    }\n  }\n  return done == (int)graph.size();\n}",
        check: "vector<vector<int>> circle = {{1}, {2}, {0}}, half = {{1}, {2}, {1}}; cout << hasOrder(graph) << hasOrder(circle) << hasOrder(half);",
        outcome: "Programs that install packages use this to find out what comes first.",
      },
    ],
    cost: {
      time: "O(n + e)",
      space: "O(n)",
      reason: "Every node is done once, and every arrow is followed twice: to count it, and to take it away.",
    },
    takeaways: [
      { code: "waiting[next]++", meaning: "Count what has to come first." },
      { code: "if (waiting[next] == 0) ready.push(next);", meaning: "Nothing left to wait for." },
    ],
  },
  {
    slug: "strongly-connected-components",
    title: "Strongly connected components",
    summary: "Find groups where everybody can reach everybody.",
    track: "Graphs",
    setup: "vector<vector<int>> graph = {{1}, {2, 3}, {0}, {4}, {5}, {3}};\nvector<bool> visited(6, false);\nvector<int> finished;",
    hints: {
      ...createHints({ isDirected: true, visited: "visited", current: "node" }, [[0, 0], [0.35, 0.5], [0, 1], [0.65, 0.5], [1, 0], [1, 1]]),
      backwards: {
        drawing: "graph",
        graph: {
          positions: [[0, 0], [0.35, 0.5], [0, 1], [0.65, 0.5], [1, 0], [1, 1]],
          isDirected: true,
          notes: "group",
          visited: "reached",
          current: "node",
        },
      },
    },
    steps: [
      {
        story: "These roads are one-way. From 0, 1 and 2 you can always get back to each other. From 3 you can't get back to 1. So there are two groups. To find them, search twice. The first time, write down the nodes in the order in which they are finished.",
        task: "Write `finish(graph, node, visited, finished)`: a depth-first search that adds the node after all its neighbours.",
        starter: "void finish(vector<vector<int>>& graph, int node,\n            vector<bool>& visited, vector<int>& finished) {\n  visited[node] = true;\n\n}",
        solution: "void finish(vector<vector<int>>& graph, int node,\n            vector<bool>& visited, vector<int>& finished) {\n  visited[node] = true;\n  for (int next : graph[node]) {\n    if (!visited[next]) finish(graph, next, visited, finished);\n  }\n  finished.push_back(node);\n}",
        check: "vector<bool> marks(6, false); vector<int> list; finish(graph, 3, marks, list); for (int node : list) cout << node;",
        outcome: "The last one in the list is the one that can reach the most.",
      },
      {
        story: "Do that for the whole graph.",
        task: "Loop `node` from 0 to 5, and call `finish` when it wasn't visited yet.",
        solution: "for (int node = 0; node < 6; node++) {\n  if (!visited[node]) finish(graph, node, visited, finished);\n}",
        check: "for (int node : finished) cout << node;",
        outcome: "0 finished last. Its group will be the first one you find.",
      },
      {
        story: "Now turn every arrow around. Groups stay groups, because a circle is still a circle. But the way from one group to the other is closed in this direction.",
        task: "Create `backwards`, a `vector<vector<int>>` with 6 empty lists. For each arrow from `node` to `next`, add `node` to `backwards[next]`.",
        solution: "vector<vector<int>> backwards(6);\nfor (int node = 0; node < 6; node++) {\n  for (int next : graph[node]) backwards[next].push_back(node);\n}",
        check: "for (auto& targets : backwards) { for (int next : targets) cout << next; cout << '|'; }",
        outcome: "A second graph with the same nodes.",
      },
      {
        story: "Search in `backwards`, and start with the node that finished last. Everything you reach belongs to its group. Then go on with the next node that has no group.",
        task: "Finish `int countGroups(backwards, finished, group)`. The function `paint` gives a group number to everything it can reach.",
        starter: "void paint(vector<vector<int>>& backwards, int node, int number, vector<int>& group) {\n  group[node] = number;\n  for (int next : backwards[node]) {\n    if (group[next] == 0) paint(backwards, next, number, group);\n  }\n}\nint countGroups(vector<vector<int>>& backwards, vector<int>& finished, vector<int>& group) {\n  int count = 0;\n  for (int i = (int)finished.size() - 1; i >= 0; i--) {\n\n  }\n  return count;\n}",
        solution: "void paint(vector<vector<int>>& backwards, int node, int number, vector<int>& group) {\n  group[node] = number;\n  for (int next : backwards[node]) {\n    if (group[next] == 0) paint(backwards, next, number, group);\n  }\n}\nint countGroups(vector<vector<int>>& backwards, vector<int>& finished, vector<int>& group) {\n  int count = 0;\n  for (int i = (int)finished.size() - 1; i >= 0; i--) {\n    if (group[finished[i]] == 0) {\n      count++;\n      paint(backwards, finished[i], count, group);\n    }\n  }\n  return count;\n}",
        check: "vector<int> test(6, 0); cout << countGroups(backwards, finished, test); for (int number : test) cout << number;",
        outcome: "0 means “no group yet”, so the numbers start at 1.",
      },
      {
        story: "Watch the numbers below the nodes.",
        task: "Create `vector<int> group(6, 0);` and an `int` called `groups` with the result of `countGroups`.",
        solution: "vector<int> group(6, 0);\nint groups = countGroups(backwards, finished, group);",
        check: "cout << groups; for (int number : group) cout << number;",
        outcome: "Two groups: 0, 1, 2 and 3, 4, 5. This way of finding them is called Kosaraju's algorithm.",
      },
    ],
    cost: {
      time: "O(n + e)",
      space: "O(n + e)",
      reason: "Two searches, each of them through the whole graph once. The graph with the turned arrows needs as much memory as the first one.",
    },
    takeaways: [
      { code: "finished.push_back(node);", meaning: "After all neighbours." },
      { code: "backwards[next].push_back(node)", meaning: "Turn the arrow around." },
    ],
  },
  {
    slug: "articulation-points",
    title: "Articulation points",
    summary: "Which node breaks the graph when it fails?",
    track: "Graphs",
    setup: "vector<vector<int>> graph = {{1, 2}, {0, 2}, {0, 1, 3}, {2, 4, 5}, {3, 5}, {3, 4}};\nvector<int> found(6, 0), low(6, 0);\nvector<bool> critical(6, false);\nint timer = 0;",
    hints: {
      ...createHints({ visited: "critical", notes: "low", current: "node" }, [[0, 0], [0, 1], [0.3, 0.5], [0.7, 0.5], [1, 0], [1, 1]]),
    },
    steps: [
      {
        story: "Think of a network of computers. If number 2 fails, 0 and 1 can no longer talk to the others. Such a node is an articulation point. You could remove every node once and check, but one depth-first search is enough. Number the nodes in the order in which you find them. `low` is the smallest number that a node can get back to without the edge it came from.",
        task: "Say that the search went from 0 to 1, and then to 2. Write 1, 2 and 3 into `found[0]`, `found[1]` and `found[2]`.",
        solution: "found[0] = 1;\nfound[1] = 2;\nfound[2] = 3;",
        check: "cout << found[0] << found[1] << found[2];",
        outcome: "Node 2 has an edge back to node 0. So its `low` will be 1.",
      },
      {
        story: "After visiting a child, look at its `low`. If the child can't get back to anything before `node`, then `node` is the only way in. The start is special: it is critical if it has more than one child in the search.",
        task: "Finish `visit`. For a new neighbour: visit it, lower `low[node]` to `low[next]` if that is smaller, and mark `node` if `low[next] >= found[node]` and `parent` isn't -1.",
        starter: "void visit(vector<vector<int>>& graph, int node, int parent, int& timer,\n           vector<int>& found, vector<int>& low, vector<bool>& critical) {\n  found[node] = low[node] = ++timer;\n  int children = 0;\n  for (int next : graph[node]) {\n    if (next == parent) continue;\n    if (found[next] != 0) {\n      low[node] = min(low[node], found[next]);\n      continue;\n    }\n    children++;\n\n  }\n  if (parent == -1 && children > 1) critical[node] = true;\n}",
        solution: "void visit(vector<vector<int>>& graph, int node, int parent, int& timer,\n           vector<int>& found, vector<int>& low, vector<bool>& critical) {\n  found[node] = low[node] = ++timer;\n  int children = 0;\n  for (int next : graph[node]) {\n    if (next == parent) continue;\n    if (found[next] != 0) {\n      low[node] = min(low[node], found[next]);\n      continue;\n    }\n    children++;\n    visit(graph, next, node, timer, found, low, critical);\n    low[node] = min(low[node], low[next]);\n    if (parent != -1 && low[next] >= found[node]) critical[node] = true;\n  }\n  if (parent == -1 && children > 1) critical[node] = true;\n}",
        check: "vector<vector<int>> star = {{1}, {0, 2, 3}, {1}, {1}}; for (int start = 0; start < 2; start++) { vector<int> a(4, 0), b(4, 0); vector<bool> c(4, false); int t = 0; visit(star, start, -1, t, a, b, c); for (bool mark : c) cout << mark; cout << ' '; }",
        outcome: "`timer` is a reference, so all calls count together.",
      },
      {
        story: "The number below each node is its `low`. Nodes that turn bright are critical.",
        task: "Create fresh `vector<int> times(6, 0);`, and call `visit` for node 0 with the parent -1. Use `times` instead of `found`.",
        solution: "vector<int> times(6, 0);\nvisit(graph, 0, -1, timer, times, low, critical);",
        check: "for (bool mark : critical) cout << mark; for (int value : low) cout << value;",
        outcome: "2 and 3 are critical. A second connection from the left side to the right side would fix both.",
      },
    ],
    cost: {
      time: "O(n + e)",
      space: "O(n)",
      reason: "It is a single depth-first search with a few more numbers for each node.",
    },
    takeaways: [
      { code: "low[node] = min(low[node], low[next]);", meaning: "What a child can reach, you can reach." },
      { code: "low[next] >= found[node]", meaning: "The child has no way around this node." },
    ],
  },
];
