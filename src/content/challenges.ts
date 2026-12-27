import type { Challenge } from "./types";

const LIST_NODE = `struct Node {
  int value;
  Node* next;
};
`;

const TREE_NODE = `struct Node {
  int value;
  Node* left = nullptr;
  Node* right = nullptr;
  Node(int value) : value(value) {}
};
`;

/** Every goal is made by running the solution, and every check tries more values than the ones on screen. */
export const CHALLENGES: Challenge[] = [
  {
    slug: "zeros-to-the-end",
    title: "Zeros to the end",
    summary: "Move every 0 to the back without mixing up the rest.",
    track: "Searching",
    brief: "Write `moveZeros(nums)`, which moves all zeros to the end. The other beads keep their order. Then call it.",
    hint: "Keep an index for the next free spot at the front, and swap every bead that isn't 0 into it.",
    setup: "vector<int> nums = {0, 4, 0, 7, 2, 0, 9};",
    starter: "void moveZeros(vector<int>& nums) {\n\n}\nmoveZeros(nums);",
    solution: `void moveZeros(vector<int>& nums) {
  int spot = 0;
  for (int i = 0; i < (int)nums.size(); i++) {
    if (nums[i] != 0) swap(nums[i], nums[spot++]);
  }
}
moveZeros(nums);`,
    check: `vector<vector<int>> tests = {{}, {0}, {1, 2}, {0, 0, 3}, {5, 0, 6}};
for (vector<int> test : tests) { moveZeros(test); for (int value : test) cout << value << ' '; }
for (int value : nums) cout << value << ' ';`,
  },
  {
    slug: "three-colors",
    title: "Three colors",
    summary: "Sort a thread that only has 0, 1 and 2.",
    track: "Sorting",
    brief: "Write `sortColors(nums)` for beads that are only 0, 1 or 2, and call it. Can you do it without `sort`?",
    hint: "Count how often each value appears, or keep one border for the zeros and one for the twos.",
    setup: "vector<int> nums = {2, 0, 1, 2, 1, 0, 0};",
    starter: "void sortColors(vector<int>& nums) {\n\n}\nsortColors(nums);",
    solution: `void sortColors(vector<int>& nums) {
  int low = 0, i = 0, high = (int)nums.size() - 1;
  while (i <= high) {
    if (nums[i] == 0) swap(nums[i++], nums[low++]);
    else if (nums[i] == 2) swap(nums[i], nums[high--]);
    else i++;
  }
}
sortColors(nums);`,
    check: `vector<vector<int>> tests = {{}, {1}, {2, 1, 0}, {2, 2, 0}, {0, 1, 2}, {1, 2, 0, 1}};
for (vector<int> test : tests) { sortColors(test); for (int value : test) cout << value; }
for (int value : nums) cout << value;`,
  },
  {
    slug: "all-subsets",
    title: "All subsets",
    summary: "Take it or leave it, in every possible way.",
    track: "Recursion",
    brief: "Write `collect(nums, i, chosen, all)`, which adds every subset of `nums` to `all`, in any order. Then call it with 0 and an empty `chosen`.",
    hint: "For each bead there are two calls: one without it and one with it. When `i` reaches the end, `chosen` is one of the subsets.",
    setup: "vector<int> nums = {1, 2, 3};\nvector<vector<int>> all;",
    starter: "void collect(vector<int>& nums, int i, vector<int> chosen, vector<vector<int>>& all) {\n\n}\ncollect(nums, 0, {}, all);",
    solution: `void collect(vector<int>& nums, int i, vector<int> chosen, vector<vector<int>>& all) {
  if (i == (int)nums.size()) {
    all.push_back(chosen);
    return;
  }
  collect(nums, i + 1, chosen, all);
  chosen.push_back(nums[i]);
  collect(nums, i + 1, chosen, all);
}
collect(nums, 0, {}, all);`,
    check: `vector<int> two = {4, 5};
vector<vector<int>> found;
collect(two, 0, {}, found);
vector<vector<int>> shown = all;
for (auto& list : {found, shown}) {
  vector<vector<int>> sorted = list;
  for (auto& items : sorted) sort(items.begin(), items.end());
  sort(sorted.begin(), sorted.end());
  for (auto& items : sorted) { for (int value : items) cout << value; cout << '|'; }
}`,
  },
  {
    slug: "merge-two-lists",
    title: "Merge two lists",
    summary: "Turn two sorted lists into one.",
    track: "Lists, stacks and queues",
    brief: "Write `Node* mergeLists(Node* a, Node* b)` for two sorted lists, and set `first` to the merged list of `first` and `second`.",
    hint: "The smaller of the two first beads is the head. Its `next` is the merged list of everything that is left.",
    setup: `${LIST_NODE}Node* first = new Node{1, new Node{4, new Node{6, nullptr}}};
Node* second = new Node{2, new Node{3, nullptr}};`,
    starter: "Node* mergeLists(Node* a, Node* b) {\n\n}\nfirst = mergeLists(first, second);",
    solution: `Node* mergeLists(Node* a, Node* b) {
  if (a == nullptr) return b;
  if (b == nullptr) return a;
  if (a->value <= b->value) {
    a->next = mergeLists(a->next, b);
    return a;
  }
  b->next = mergeLists(a, b->next);
  return b;
}
first = mergeLists(first, second);`,
    check: `for (Node* node = first; node != nullptr; node = node->next) cout << node->value << ' ';
Node* merged = mergeLists(nullptr, mergeLists(new Node{5, new Node{7, nullptr}}, new Node{5, nullptr}));
for (Node* node = merged; node != nullptr; node = node->next) cout << node->value << ' ';
cout << (mergeLists(nullptr, nullptr) == nullptr);`,
  },
  {
    slug: "two-sum",
    title: "Two sum",
    summary: "Find the two beads that add up to a number.",
    track: "Hashing",
    brief: "Write `vector<int> twoSum(vector<int>& nums, int target)`. It returns the indexes of the two beads that add up to `target`, with the smaller index first, or an empty vector. Then create `spots` for the target 11.",
    hint: "Go through the thread once. Remember every value and its index in an `unordered_map`, and ask it for the missing part.",
    setup: "vector<int> nums = {8, 1, 5, 6, 9};",
    starter: "vector<int> twoSum(vector<int>& nums, int target) {\n\n  return {};\n}\nvector<int> spots = twoSum(nums, 11);",
    solution: `vector<int> twoSum(vector<int>& nums, int target) {
  unordered_map<int, int> seen;
  for (int i = 0; i < (int)nums.size(); i++) {
    int missing = target - nums[i];
    if (seen.count(missing)) return {seen[missing], i};
    seen[nums[i]] = i;
  }
  return {};
}
vector<int> spots = twoSum(nums, 11);`,
    check: `vector<int> same = {3, 3}, one = {4}, negative = {-2, 7, 5};
for (int spot : spots) cout << spot;
for (int spot : twoSum(same, 6)) cout << spot;
cout << twoSum(one, 8).size() << twoSum(nums, 100).size();
for (int spot : twoSum(negative, 3)) cout << spot;`,
  },
  {
    slug: "mirror-a-tree",
    title: "Mirror a tree",
    summary: "Swap left and right, all the way down.",
    track: "Trees",
    brief: "Write `mirror(Node* node)`, which turns the tree into its mirror image, and call it with `root`.",
    hint: "Swap the two children of a bead, and let the function do the same for each of them.",
    setup: `${TREE_NODE}Node* root = new Node(5);
root->left = new Node(3);
root->right = new Node(8);
root->left->left = new Node(1);
root->left->right = new Node(4);`,
    starter: "void mirror(Node* node) {\n\n}\nmirror(root);",
    solution: `void mirror(Node* node) {
  if (node == nullptr) return;
  swap(node->left, node->right);
  mirror(node->left);
  mirror(node->right);
}
mirror(root);`,
    check: `function<void(Node*)> show = [&](Node* node) { if (node == nullptr) { cout << '.'; return; } cout << '(' << node->value; show(node->left); show(node->right); cout << ')'; };
show(root);
Node* chain = new Node(1); chain->left = new Node(2); chain->left->left = new Node(3);
mirror(chain); show(chain); mirror(nullptr);`,
  },
  {
    slug: "the-biggest-three",
    title: "The biggest three",
    summary: "Pick the winners without sorting everyone.",
    track: "Heaps",
    brief: "Write `vector<int> biggest(vector<int>& nums, int k)`. It returns the `k` biggest values, from big to small. Then create `winners` with the biggest 3.",
    hint: "A `priority_queue` hands out the biggest value first. Take `k` of them.",
    setup: "vector<int> nums = {4, 9, 1, 7, 3, 8};",
    starter: "vector<int> biggest(vector<int>& nums, int k) {\n\n}\nvector<int> winners = biggest(nums, 3);",
    solution: `vector<int> biggest(vector<int>& nums, int k) {
  priority_queue<int> heap;
  for (int value : nums) heap.push(value);
  vector<int> result;
  for (int i = 0; i < k; i++) {
    result.push_back(heap.top());
    heap.pop();
  }
  return result;
}
vector<int> winners = biggest(nums, 3);`,
    check: `vector<int> same = {2, 2, 5};
for (int value : winners) cout << value << ' ';
for (int value : biggest(same, 2)) cout << value << ' ';
cout << biggest(same, 0).size();`,
  },
  {
    slug: "count-inversions",
    title: "Count the inversions",
    summary: "How far is a thread from being sorted?",
    track: "Divide and conquer",
    brief: "An inversion is a pair of beads in the wrong order. Write `int inversions(vector<int> nums)`, and create `count` with the answer for `nums`.",
    hint: "Comparing all pairs works. It gets faster inside merge sort: when a bead from the right half wins, it jumps over everything that is left in the left half.",
    setup: "vector<int> nums = {3, 1, 4, 2};",
    starter: "int inversions(vector<int> nums) {\n\n}\nint count = inversions(nums);",
    solution: `int inversions(vector<int> nums) {
  int total = 0;
  for (int i = 0; i < (int)nums.size(); i++) {
    for (int j = i + 1; j < (int)nums.size(); j++) {
      if (nums[i] > nums[j]) total++;
    }
  }
  return total;
}
int count = inversions(nums);`,
    check: "cout << count << ' ' << inversions({}) << ' ' << inversions({1, 2, 3}) << ' ' << inversions({5, 4, 3, 2, 1}) << ' ' << inversions({2, 2, 1});",
  },
  {
    slug: "merge-meetings",
    title: "Merge the meetings",
    summary: "Turn overlapping times into single blocks.",
    track: "Greedy choices",
    brief: "Write `vector<pair<int, int>> mergeAll(vector<pair<int, int>> meetings)`. Meetings that overlap or touch become one. The result is sorted. Then create `blocks` with it.",
    hint: "Sort by the start. Then each meeting either makes the last block longer, or starts a new one.",
    setup: "vector<pair<int, int>> meetings = {{6, 8}, {1, 3}, {2, 5}, {9, 10}};",
    starter: "vector<pair<int, int>> mergeAll(vector<pair<int, int>> meetings) {\n\n}\nvector<pair<int, int>> blocks = mergeAll(meetings);",
    solution: `vector<pair<int, int>> mergeAll(vector<pair<int, int>> meetings) {
  sort(meetings.begin(), meetings.end());
  vector<pair<int, int>> result;
  for (auto [from, to] : meetings) {
    if (!result.empty() && from <= result.back().second) {
      result.back().second = max(result.back().second, to);
    } else {
      result.push_back({from, to});
    }
  }
  return result;
}
vector<pair<int, int>> blocks = mergeAll(meetings);`,
    check: `for (auto& block : blocks) cout << block.first << '-' << block.second << ' ';
for (auto& block : mergeAll({{1, 9}, {2, 3}, {9, 12}})) cout << block.first << '-' << block.second << ' ';
cout << mergeAll({}).size();`,
  },
  {
    slug: "no-two-neighbours",
    title: "No two neighbours",
    summary: "Collect the most, but never two beads side by side.",
    track: "Dynamic programming",
    brief: "Write `int most(vector<int>& nums)`: the biggest sum of beads when no two of them are neighbours. Then create `best` with the answer for `nums`.",
    hint: "For each bead, you either skip it and keep the best so far, or take it and add the best from two beads before.",
    setup: "vector<int> nums = {2, 7, 9, 3, 1, 8};",
    starter: "int most(vector<int>& nums) {\n\n}\nint best = most(nums);",
    solution: `int most(vector<int>& nums) {
  int before = 0, best = 0;
  for (int value : nums) {
    int next = max(best, before + value);
    before = best;
    best = next;
  }
  return best;
}
int best = most(nums);`,
    check: "vector<int> none, one = {5}, two = {2, 1, 1, 2}, three = {5, 5, 10, 100, 10, 5}; cout << best << ' ' << most(none) << ' ' << most(one) << ' ' << most(two) << ' ' << most(three);",
  },
  {
    slug: "count-the-islands",
    title: "Count the islands",
    summary: "Explore a map, one piece of land at a time.",
    track: "Graphs",
    brief: "On this map, 1 is land and 0 is water. Pieces of land that touch at a side form an island. Write `int islands(vector<vector<int>> map)`, and create `count` with the answer.",
    hint: "When you find land, count it, and sink everything that is connected to it. A second function that calls itself for the four sides can do that.",
    setup: "vector<vector<int>> grid = {{1, 1, 0, 0}, {0, 1, 0, 1}, {0, 0, 0, 1}, {1, 0, 0, 0}};",
    hints: { grid: { drawing: "grid", quietText: "0" }, map: { drawing: "grid", quietText: "0" } },
    starter: "int islands(vector<vector<int>> map) {\n\n}\nint count = islands(grid);",
    solution: `void sink(vector<vector<int>>& map, int row, int column) {
  if (row < 0 || row >= (int)map.size()) return;
  if (column < 0 || column >= (int)map[0].size()) return;
  if (map[row][column] == 0) return;
  map[row][column] = 0;
  sink(map, row - 1, column);
  sink(map, row + 1, column);
  sink(map, row, column - 1);
  sink(map, row, column + 1);
}
int islands(vector<vector<int>> map) {
  int total = 0;
  for (int row = 0; row < (int)map.size(); row++) {
    for (int column = 0; column < (int)map[0].size(); column++) {
      if (map[row][column] == 1) {
        total++;
        sink(map, row, column);
      }
    }
  }
  return total;
}
int count = islands(grid);`,
    check: "cout << count << islands({{0, 0}}) << islands({{1, 0}, {0, 1}}) << islands({{1, 1}, {1, 1}}) << islands({{1, 0, 1, 0, 1}});",
  },
  {
    slug: "spread-the-news",
    title: "Spread the news",
    summary: "When does the last village hear about it?",
    track: "Shortest and cheapest paths",
    brief: "`graph[node]` lists the neighbours of a village and the minutes to get there. Write `int lastToHear(graph, start)`: the minutes until everybody knows, or -1 if somebody never does. Then create `minutes` for the start 0.",
    hint: "Find the shortest way to every village with Dijkstra's algorithm. The answer is the longest one of them.",
    setup: "vector<vector<pair<int, int>>> graph = {{{1, 2}, {2, 7}}, {{2, 3}, {3, 6}}, {{3, 1}}, {}};",
    hints: {
      graph: {
        drawing: "graph",
        graph: { positions: [[0, 0.5], [0.45, 0], [0.45, 1], [1, 0.5]], isDirected: true, notes: "distance", current: "node" },
      },
    },
    starter: "int lastToHear(vector<vector<pair<int, int>>>& graph, int start) {\n\n}\nint minutes = lastToHear(graph, 0);",
    solution: `int lastToHear(vector<vector<pair<int, int>>>& graph, int start) {
  vector<int> distance(graph.size(), INT_MAX);
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> nearest;
  distance[start] = 0;
  nearest.push({0, start});
  while (!nearest.empty()) {
    auto [far, node] = nearest.top();
    nearest.pop();
    if (far > distance[node]) continue;
    for (auto [next, length] : graph[node]) {
      if (far + length < distance[next]) {
        distance[next] = far + length;
        nearest.push({distance[next], next});
      }
    }
  }
  int last = *max_element(distance.begin(), distance.end());
  return last == INT_MAX ? -1 : last;
}
int minutes = lastToHear(graph, 0);`,
    check: "vector<vector<pair<int, int>>> alone = {{}, {}}, one = {{}}; cout << minutes << ' ' << lastToHear(graph, 1) << ' ' << lastToHear(alone, 0) << ' ' << lastToHear(one, 0);",
  },
];

export const findChallenge = (slug: string) => CHALLENGES.find((challenge) => challenge.slug === slug);
