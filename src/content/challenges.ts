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
  {
    slug: "rotate-by-one",
    title: "Rotate by one",
    summary: "Shift every bead one step to the right and wrap the last one around.",
    track: "Searching",
    brief: "Write `rotateRight(nums)`, which moves the last bead to the front and shifts the rest one spot to the right. Then call it.",
    hint: "Save the last value, walk backwards copying each bead from the one before it, and put the saved value at index 0.",
    setup: "vector<int> nums = {3, 7, 2, 9, 5};",
    starter: "void rotateRight(vector<int>& nums) {\n\n}\nrotateRight(nums);",
    solution: `void rotateRight(vector<int>& nums) {
  if (nums.empty()) return;
  int last = nums.back();
  for (int i = (int)nums.size() - 1; i > 0; i--) {
    nums[i] = nums[i - 1];
  }
  nums[0] = last;
}
rotateRight(nums);`,
    check: `vector<vector<int>> tests = {{}, {4}, {1, 2}, {10, 20, 30, 40}};
for (vector<int> test : tests) { rotateRight(test); for (int value : test) cout << value << ' '; cout << '|'; }
for (int value : nums) cout << value << ' ';`,
  },
  {
    slug: "first-and-last",
    title: "First and last",
    summary: "Find where a repeated value starts and ends in a sorted thread.",
    track: "Searching",
    brief: "Write `vector<int> rangeOf(vector<int>& nums, int target)`. Return `{first, last}` indexes of `target` in the sorted thread, or `{-1, -1}` if it is missing. Then create `found` for target 5.",
    hint: "Run binary search twice: once moving left when you find a match, and once moving right.",
    setup: "vector<int> nums = {1, 3, 5, 5, 5, 7, 9};",
    starter: "vector<int> rangeOf(vector<int>& nums, int target) {\n\n  return {-1, -1};\n}\nvector<int> found = rangeOf(nums, 5);",
    solution: `int findBound(vector<int>& nums, int target, bool findFirst) {
  int left = 0, right = (int)nums.size() - 1, answer = -1;
  while (left <= right) {
    int mid = left + (right - left) / 2;
    if (nums[mid] == target) {
      answer = mid;
      if (findFirst) right = mid - 1;
      else left = mid + 1;
    } else if (nums[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return answer;
}
vector<int> rangeOf(vector<int>& nums, int target) {
  return {findBound(nums, target, true), findBound(nums, target, false)};
}
vector<int> found = rangeOf(nums, 5);`,
    check: `vector<int> empty, single = {5}, missing = {1, 2, 4};
for (int v : found) cout << v << ' ';
for (int v : rangeOf(nums, 1)) cout << v << ' ';
for (int v : rangeOf(nums, 6)) cout << v << ' ';
for (int v : rangeOf(single, 5)) cout << v << ' ';
for (int v : rangeOf(empty, 5)) cout << v << ' ';
for (int v : rangeOf(missing, 3)) cout << v << ' ';`,
  },
  {
    slug: "search-rotated",
    title: "Search a rotated thread",
    summary: "Find a value in a sorted thread that was cut and spun.",
    track: "Searching",
    brief: "Write `int searchRotated(vector<int>& nums, int target)` to return the index of `target`, or -1 if missing. Then create `spot` for target 0.",
    hint: "At every middle bead, one half is still sorted. Check whether `target` lies inside that sorted half.",
    setup: "vector<int> nums = {6, 7, 9, 0, 2, 4, 5};",
    starter: "int searchRotated(vector<int>& nums, int target) {\n\n  return -1;\n}\nint spot = searchRotated(nums, 0);",
    solution: `int searchRotated(vector<int>& nums, int target) {
  int left = 0, right = (int)nums.size() - 1;
  while (left <= right) {
    int mid = left + (right - left) / 2;
    if (nums[mid] == target) return mid;
    if (nums[left] <= nums[mid]) {
      if (target >= nums[left] && target < nums[mid]) right = mid - 1;
      else left = mid + 1;
    } else {
      if (target > nums[mid] && target <= nums[right]) left = mid + 1;
      else right = mid - 1;
    }
  }
  return -1;
}
int spot = searchRotated(nums, 0);`,
    check: `vector<int> empty, one = {3}, shifted = {4, 5, 6, 1, 2, 3};
cout << spot << ' ' << searchRotated(nums, 6) << ' ' << searchRotated(nums, 8) << ' ';
cout << searchRotated(shifted, 2) << ' ' << searchRotated(one, 3) << ' ' << searchRotated(empty, 3);`,
  },
  {
    slug: "best-time-to-buy",
    title: "Best time to buy",
    summary: "Pick one day to buy and a later day to sell for the biggest gain.",
    track: "Greedy choices",
    brief: "Write `int maxProfit(vector<int>& prices)`, returning the largest profit from one buy and one later sell (or 0 if prices only drop). Then create `profit`.",
    hint: "Walk through the prices while tracking the lowest price seen so far and the best profit you could make today.",
    setup: "vector<int> prices = {7, 1, 5, 3, 6, 4};",
    starter: "int maxProfit(vector<int>& prices) {\n\n  return 0;\n}\nint profit = maxProfit(prices);",
    solution: `int maxProfit(vector<int>& prices) {
  if (prices.empty()) return 0;
  int lowest = prices[0], best = 0;
  for (int i = 1; i < (int)prices.size(); i++) {
    best = max(best, prices[i] - lowest);
    lowest = min(lowest, prices[i]);
  }
  return best;
}
int profit = maxProfit(prices);`,
    check: `vector<int> down = {9, 7, 4, 2}, empty, one = {5}, flat = {3, 3, 3};
cout << profit << ' ' << maxProfit(down) << ' ' << maxProfit(empty) << ' ' << maxProfit(one) << ' ' << maxProfit(flat);`,
  },
  {
    slug: "balanced-brackets",
    title: "Balanced brackets",
    summary: "Check whether every opening bracket closes in the right order.",
    track: "Lists, stacks and queues",
    brief: "Write `bool isBalanced(string text)` for `()`, `[]` and `{}`. Return true when every bracket matches properly. Then create `ok` for `text`.",
    hint: "Push opening brackets onto a `stack<char>`. On a closing bracket, the stack must not be empty and its top must be the matching opener.",
    setup: 'string text = "{[()]}";',
    starter: "bool isBalanced(string text) {\n\n  return false;\n}\nbool ok = isBalanced(text);",
    solution: `bool isBalanced(string text) {
  stack<char> open;
  for (char ch : text) {
    if (ch == '(' || ch == '[' || ch == '{') {
      open.push(ch);
    } else {
      if (open.empty()) return false;
      char top = open.top();
      open.pop();
      if (ch == ')' && top != '(') return false;
      if (ch == ']' && top != '[') return false;
      if (ch == '}' && top != '{') return false;
    }
  }
  return open.empty();
}
bool ok = isBalanced(text);`,
    check: `cout << ok << ' ' << isBalanced("") << ' ' << isBalanced("([)]") << ' ' << isBalanced("(((") << ' ' << isBalanced(")") << ' ' << isBalanced("[]{}()");`,
  },
  {
    slug: "middle-of-list",
    title: "Middle of a list",
    summary: "Reach the centre bead in a single pass.",
    track: "Lists, stacks and queues",
    brief: "Write `Node* middleNode(Node* head)`. For an even length, return the second middle bead. Then create `middle` for `head`.",
    hint: "Move one pointer one step at a time and another pointer two steps at a time. When the fast one finishes, the slow one is in the middle.",
    setup: `${LIST_NODE}Node* head = new Node{1, new Node{2, new Node{3, new Node{4, new Node{5, nullptr}}}}};`,
    starter: "Node* middleNode(Node* head) {\n\n  return nullptr;\n}\nNode* middle = middleNode(head);",
    solution: `Node* middleNode(Node* head) {
  Node* slow = head;
  Node* fast = head;
  while (fast != nullptr && fast->next != nullptr) {
    slow = slow->next;
    fast = fast->next->next;
  }
  return slow;
}
Node* middle = middleNode(head);`,
    check: `Node* even = new Node{10, new Node{20, new Node{30, new Node{40, nullptr}}}};
Node* single = new Node{9, nullptr};
cout << middle->value << ' ' << middleNode(even)->value << ' ' << middleNode(single)->value << ' ' << (middleNode(nullptr) == nullptr);`,
  },
  {
    slug: "remove-sorted-dups",
    title: "Remove duplicates",
    summary: "Drop repeated values from a sorted linked list.",
    track: "Lists, stacks and queues",
    brief: "Write `Node* removeDuplicates(Node* head)` for a sorted list so each value appears only once, keeping their order. Then call it on `head`.",
    hint: "Whenever `current->value == current->next->value`, skip over `current->next` instead of advancing `current`.",
    setup: `${LIST_NODE}Node* head = new Node{1, new Node{1, new Node{2, new Node{3, new Node{3, new Node{3, nullptr}}}}}};`,
    starter: "Node* removeDuplicates(Node* head) {\n\n  return head;\n}\nhead = removeDuplicates(head);",
    solution: `Node* removeDuplicates(Node* head) {
  Node* current = head;
  while (current != nullptr && current->next != nullptr) {
    if (current->value == current->next->value) {
      current->next = current->next->next;
    } else {
      current = current->next;
    }
  }
  return head;
}
head = removeDuplicates(head);`,
    check: `for (Node* n = head; n != nullptr; n = n->next) cout << n->value << ' ';
Node* allSame = removeDuplicates(new Node{7, new Node{7, new Node{7, nullptr}}});
for (Node* n = allSame; n != nullptr; n = n->next) cout << n->value << ' ';
cout << (removeDuplicates(nullptr) == nullptr);`,
  },
  {
    slug: "majority-element",
    title: "Majority element",
    summary: "Find the value that shows up more than half the time.",
    track: "Hashing",
    brief: "Write `int majority(vector<int>& nums)`, returning the value that appears more than `nums.size() / 2` times, or -1 if none does. Then create `winner`.",
    hint: "Count occurrences with an `unordered_map`, or cancel different pairs using a candidate and a counter (and verify the candidate at the end).",
    setup: "vector<int> nums = {3, 2, 3, 1, 3, 3, 2};",
    starter: "int majority(vector<int>& nums) {\n\n  return -1;\n}\nint winner = majority(nums);",
    solution: `int majority(vector<int>& nums) {
  unordered_map<int, int> counts;
  int need = (int)nums.size() / 2;
  for (int value : nums) {
    counts[value]++;
    if (counts[value] > need) return value;
  }
  return -1;
}
int winner = majority(nums);`,
    check: `vector<int> none = {1, 2, 3, 4}, single = {9}, empty;
cout << winner << ' ' << majority(none) << ' ' << majority(single) << ' ' << majority(empty);`,
  },
  {
    slug: "find-the-duplicate",
    title: "Find the duplicate",
    summary: "Spot the repeated bead in a thread of N + 1 numbers.",
    track: "Hashing",
    brief: "Write `int findDuplicate(vector<int>& nums)` to return the number that appears more than once (or -1 if all are unique). Then create `dup`.",
    hint: "Keep track of values you have already seen in an `unordered_set` or `unordered_map`.",
    setup: "vector<int> nums = {3, 1, 4, 2, 4};",
    starter: "int findDuplicate(vector<int>& nums) {\n\n  return -1;\n}\nint dup = findDuplicate(nums);",
    solution: `int findDuplicate(vector<int>& nums) {
  unordered_map<int, int> seen;
  for (int value : nums) {
    if (seen.count(value)) return value;
    seen[value] = 1;
  }
  return -1;
}
int dup = findDuplicate(nums);`,
    check: `vector<int> same = {2, 2}, unique = {1, 2, 3}, empty;
cout << dup << ' ' << findDuplicate(same) << ' ' << findDuplicate(unique) << ' ' << findDuplicate(empty);`,
  },
  {
    slug: "tree-height",
    title: "Height of a tree",
    summary: "Measure the longest path of beads from the root down to a leaf.",
    track: "Trees",
    brief: "Write `int height(Node* node)`, counting how many beads are on the longest path from `node` to a leaf (0 for `nullptr`). Then create `depth` for `root`.",
    hint: "An empty tree has height 0. Otherwise it is 1 plus the taller of the left and right subtrees.",
    setup: `${TREE_NODE}Node* root = new Node(4);
root->left = new Node(2);
root->right = new Node(7);
root->left->left = new Node(1);
root->left->left->left = new Node(0);`,
    starter: "int height(Node* node) {\n\n  return 0;\n}\nint depth = height(root);",
    solution: `int height(Node* node) {
  if (node == nullptr) return 0;
  return 1 + max(height(node->left), height(node->right));
}
int depth = height(root);`,
    check: `Node* one = new Node(5);
cout << depth << ' ' << height(one) << ' ' << height(nullptr);`,
  },
  {
    slug: "trapping-rain-water",
    title: "Trap the rain water",
    summary: "Count how much water fits between walls of different heights.",
    track: "Dynamic programming",
    brief: "Each value in `bars` is a wall height. Write `int trappedWater(vector<int>& bars)`, returning how many units of water stay between them. Then create `water`.",
    hint: "At index `i`, water can rise to `min(tallestLeft[i], tallestRight[i]) - bars[i]`. Precompute those two arrays or walk inward with two pointers.",
    setup: "vector<int> bars = {3, 0, 2, 0, 4};",
    starter: "int trappedWater(vector<int>& bars) {\n\n  return 0;\n}\nint water = trappedWater(bars);",
    solution: `int trappedWater(vector<int>& bars) {
  int left = 0, right = (int)bars.size() - 1;
  int leftMax = 0, rightMax = 0, total = 0;
  while (left < right) {
    if (bars[left] < bars[right]) {
      if (bars[left] >= leftMax) leftMax = bars[left];
      else total += leftMax - bars[left];
      left++;
    } else {
      if (bars[right] >= rightMax) rightMax = bars[right];
      else total += rightMax - bars[right];
      right--;
    }
  }
  return total;
}
int water = trappedWater(bars);`,
    check: `vector<int> empty, flat = {2, 2, 2}, valley = {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1};
cout << water << ' ' << trappedWater(empty) << ' ' << trappedWater(flat) << ' ' << trappedWater(valley);`,
  },
  {
    slug: "connect-the-ropes",
    title: "Connect the ropes",
    summary: "Tie every rope into one with the smallest total cost.",
    track: "Heaps",
    brief: "Joining two ropes costs the sum of their lengths. Write `int minRopeCost(vector<int>& ropes)` returning the minimum total cost to connect them all. Then create `cost`.",
    hint: "Always tie the two shortest ropes first using a min `priority_queue`, then push their combined length back in.",
    setup: "vector<int> ropes = {4, 3, 2, 6};",
    starter: "int minRopeCost(vector<int>& ropes) {\n\n  return 0;\n}\nint cost = minRopeCost(ropes);",
    solution: `int minRopeCost(vector<int>& ropes) {
  if ((int)ropes.size() <= 1) return 0;
  priority_queue<int, vector<int>, greater<int>> shortest;
  for (int len : ropes) shortest.push(len);
  int total = 0;
  while ((int)shortest.size() > 1) {
    int first = shortest.top(); shortest.pop();
    int second = shortest.top(); shortest.pop();
    int joined = first + second;
    total += joined;
    shortest.push(joined);
  }
  return total;
}
int cost = minRopeCost(ropes);`,
    check: `vector<int> empty, one = {5}, two = {3, 8};
cout << cost << ' ' << minRopeCost(empty) << ' ' << minRopeCost(one) << ' ' << minRopeCost(two);`,
  },
  {
    slug: "single-number",
    title: "Single number",
    summary: "Find the only bead that does not have a matching twin.",
    track: "Hashing",
    brief: "Every bead in `nums` appears twice except one. Write `int singleNumber(vector<int>& nums)` to return that lonely value. Then create `alone`.",
    hint: "XORing a number with itself gives 0, and XORing with 0 leaves a number unchanged. Or count with an `unordered_map`.",
    setup: "vector<int> nums = {4, 1, 2, 1, 2};",
    starter: "int singleNumber(vector<int>& nums) {\n\n  return 0;\n}\nint alone = singleNumber(nums);",
    solution: `int singleNumber(vector<int>& nums) {
  int result = 0;
  for (int value : nums) result = result ^ value;
  return result;
}
int alone = singleNumber(nums);`,
    check: `vector<int> one = {7}, neg = {-3, 5, -3};
cout << alone << ' ' << singleNumber(one) << ' ' << singleNumber(neg);`,
  },
  {
    slug: "valid-anagram",
    title: "Valid anagram",
    summary: "Check whether two words use the exact same letters.",
    track: "Hashing",
    brief: "Write `bool isAnagram(string a, string b)`. Return true when `b` can be made by rearranging the letters of `a`. Then create `match`.",
    hint: "Two strings of different lengths cannot match. Count each letter in an `unordered_map<char, int>` — add for `a`, subtract for `b`.",
    setup: 'string first = "listen";\nstring second = "silent";',
    starter: "bool isAnagram(string a, string b) {\n\n  return false;\n}\nbool match = isAnagram(first, second);",
    solution: `bool isAnagram(string a, string b) {
  if (a.size() != b.size()) return false;
  unordered_map<char, int> counts;
  for (char ch : a) counts[ch]++;
  for (char ch : b) {
    counts[ch]--;
    if (counts[ch] < 0) return false;
  }
  return true;
}
bool match = isAnagram(first, second);`,
    check: `cout << match << ' ' << isAnagram("rat", "car") << ' ' << isAnagram("a", "ab") << ' ' << isAnagram("", "") << ' ' << isAnagram("aabb", "baba");`,
  },
  {
    slug: "rotate-array-k",
    title: "Rotate by k",
    summary: "Shift every bead k places to the right, wrapping around the end.",
    track: "Searching",
    brief: "Write `rotateBy(nums, k)`, shifting all beads `k` steps to the right (wrapping around). Then call it with `k = 2`.",
    hint: "Use `k = k % nums.size()`. Reverse the whole thread, then reverse the first `k` beads, then reverse the rest.",
    setup: "vector<int> nums = {1, 2, 3, 4, 5, 6};",
    starter: "void rotateBy(vector<int>& nums, int k) {\n\n}\nrotateBy(nums, 2);",
    solution: `void rotateBy(vector<int>& nums, int k) {
  int n = (int)nums.size();
  if (n == 0) return;
  k = k % n;
  reverse(nums.begin(), nums.end());
  reverse(nums.begin(), nums.begin() + k);
  reverse(nums.begin() + k, nums.end());
}
rotateBy(nums, 2);`,
    check: `vector<int> empty, one = {9}, full = {1, 2, 3};
rotateBy(empty, 3); rotateBy(one, 5); rotateBy(full, 6);
for (int v : nums) cout << v << ' ';
cout << '|';
for (int v : one) cout << v << ' ';
for (int v : full) cout << v << ' ';
cout << empty.size();`,
  },
  {
    slug: "product-except-self",
    title: "Product except self",
    summary: "Multiply every other bead without using division.",
    track: "Searching",
    brief: "Write `vector<int> productExceptSelf(vector<int>& nums)` where each slot holds the product of all other beads, without dividing. Then create `products`.",
    hint: "Walk left to right storing prefix products, then walk right to left multiplying by the running suffix product.",
    setup: "vector<int> nums = {1, 2, 3, 4};",
    starter: "vector<int> productExceptSelf(vector<int>& nums) {\n\n  return {};\n}\nvector<int> products = productExceptSelf(nums);",
    solution: `vector<int> productExceptSelf(vector<int>& nums) {
  int n = (int)nums.size();
  vector<int> result(n, 1);
  int prefix = 1;
  for (int i = 0; i < n; i++) {
    result[i] = prefix;
    prefix *= nums[i];
  }
  int suffix = 1;
  for (int i = n - 1; i >= 0; i--) {
    result[i] *= suffix;
    suffix *= nums[i];
  }
  return result;
}
vector<int> products = productExceptSelf(nums);`,
    check: `vector<int> withZero = {2, 0, 3, 4}, two = {5, 6};
for (int v : products) cout << v << ' ';
cout << '|';
for (int v : productExceptSelf(withZero)) cout << v << ' ';
cout << '|';
for (int v : productExceptSelf(two)) cout << v << ' ';`,
  },
  {
    slug: "best-time-to-buy-ii",
    title: "Buy and sell many times",
    summary: "Catch every upward climb in price for the biggest total profit.",
    track: "Greedy choices",
    brief: "Write `int totalProfit(vector<int>& prices)`. You may buy and sell as many times as you like, holding at most one share at a time. Then create `gain`.",
    hint: "Every day the price rises from yesterday, add that positive difference to your total profit.",
    setup: "vector<int> prices = {7, 1, 5, 3, 6, 4};",
    starter: "int totalProfit(vector<int>& prices) {\n\n  return 0;\n}\nint gain = totalProfit(prices);",
    solution: `int totalProfit(vector<int>& prices) {
  int total = 0;
  for (int i = 1; i < (int)prices.size(); i++) {
    if (prices[i] > prices[i - 1]) total += prices[i] - prices[i - 1];
  }
  return total;
}
int gain = totalProfit(prices);`,
    check: `vector<int> up = {1, 2, 3, 4, 5}, down = {9, 5, 2}, empty;
cout << gain << ' ' << totalProfit(up) << ' ' << totalProfit(down) << ' ' << totalProfit(empty);`,
  },
  {
    slug: "fibonacci-number",
    title: "Fibonacci number",
    summary: "Add the previous two beads to find the next one.",
    track: "Dynamic programming",
    brief: "Write `int fib(int n)` where `fib(0) = 0`, `fib(1) = 1`, and each next value is the sum of the two before it. Then create `answer` for `n = 8`.",
    hint: "Keep just the last two values in variables and step forward from 2 to `n`.",
    setup: "int n = 8;",
    starter: "int fib(int n) {\n\n  return 0;\n}\nint answer = fib(n);",
    solution: `int fib(int n) {
  if (n <= 1) return n;
  int prev = 0, curr = 1;
  for (int i = 2; i <= n; i++) {
    int next = prev + curr;
    prev = curr;
    curr = next;
  }
  return curr;
}
int answer = fib(n);`,
    check: `cout << answer << ' ' << fib(0) << ' ' << fib(1) << ' ' << fib(2) << ' ' << fib(10);`,
  },
];

export const findChallenge = (slug: string) => CHALLENGES.find((challenge) => challenge.slug === slug);
