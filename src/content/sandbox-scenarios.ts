import type { Hints } from "@/scene/hints";

export type SandboxScenario = { name: string; code: string; hints?: Hints };

export const SANDBOX_SCENARIOS: SandboxScenario[] = [
  { name: "A few numbers", code: "vector<int> nums = {7, 3, 9, 1, 5};" },
  { name: "Nothing", code: "" },
  { name: "A sorted thread", code: "vector<int> nums = {2, 4, 6, 8, 10, 12, 14};" },
  {
    name: "A linked list",
    code: `struct Node {
  int value;
  Node* next;
};
Node* third = new Node{3, nullptr};
Node* second = new Node{2, third};
Node* head = new Node{1, second};`,
  },
  {
    name: "A binary tree",
    code: `struct Node {
  int value;
  Node* left = nullptr;
  Node* right = nullptr;
  Node(int value) : value(value) {}
};
Node* root = new Node(4);
root->left = new Node(2);
root->right = new Node(6);
root->left->left = new Node(1);
root->left->right = new Node(3);`,
  },
  {
    name: "A graph",
    code: "vector<vector<int>> graph = {{1, 2}, {0, 3}, {0, 3}, {1, 2, 4}, {3}};\nvector<bool> visited(5, false);",
    hints: {
      graph: {
        drawing: "graph",
        graph: {
          positions: [[0, 0.5], [0.33, 0], [0.33, 1], [0.66, 0.5], [1, 0.5]],
          visited: "visited",
          current: "node",
        },
      },
    },
  },
  { name: "A grid", code: "vector<vector<int>> grid(4, vector<int>(5, 0));" },
];

/** Code to start from, for the list in the sandbox. */
export const CODE_REFERENCE: { heading: string; examples: [code: string, meaning: string][] }[] = [
  {
    heading: "vector",
    examples: [
      ["vector<int> values = {4, 2, 7};", "Create a thread with three beads."],
      ["vector<int> zeros(5, 0);", "Five beads that are all 0."],
      ["nums.push_back(8);", "Add a bead at the end."],
      ["nums.pop_back();", "Remove the last bead."],
      ["nums.insert(nums.begin() + 1, 6);", "Put a 6 at index 1."],
      ["nums.erase(nums.begin());", "Remove the first bead."],
      ["nums.erase(nums.begin() + 1, nums.begin() + 3);", "Remove a range of beads."],
      ["nums.clear();", "Remove every bead."],
      ["vector<vector<int>> grid(3, vector<int>(4, 0));", "Make a 3×4 grid filled with 0."],
      ["for (int value : nums) cout << value << ' ';", "Print every bead."],
    ],
  },
  {
    heading: "Strings",
    examples: [
      ["string text = \"nativeDSA\";\ncout << text.substr(0, 6);", "Cut out part of a string."],
      ["string text = \"beads\";\ncout << text.find('a');", "Find where a character first appears."],
      ["string text = \"banana\";\ncout << count(text.begin(), text.end(), 'a');", "Count how often a character appears."],
      ["int num = stoi(\"42\");\ncout << num + 1;", "Turn text into a number."],
      ["string text = \"n=\" + to_string(7);\ncout << text;", "Turn a number into text."],
    ],
  },
  {
    heading: "Algorithms",
    examples: [
      ["sort(nums.begin(), nums.end());", "Sort from small to big."],
      ["sort(nums.begin(), nums.end(), greater<int>());", "Sort from big to small."],
      ["reverse(nums.begin(), nums.end());", "Turn the order around."],
      ["swap(nums[0], nums[1]);", "Two beads trade places."],
      ["auto spot = find(nums.begin(), nums.end(), 9);", "Point at the first 9."],
      ["cout << *max_element(nums.begin(), nums.end());", "Print the biggest one."],
      ["cout << accumulate(nums.begin(), nums.end(), 0);", "Print the sum."],
    ],
  },
  {
    heading: "Stacks and queues",
    examples: [
      ["stack<int> plates;\nplates.push(1);\nplates.push(2);", "The last one in is the first one out."],
      ["queue<int> line;\nline.push(1);\nline.push(2);", "The first one in is the first one out."],
      ["priority_queue<int> heap;\nfor (int value : {3, 9, 4}) heap.push(value);", "The biggest one is always on top."],
      ["priority_queue<int, vector<int>, greater<int>> minHeap;\nfor (int value : {9, 3, 5}) minHeap.push(value);", "The smallest one is always on top."],
      ["deque<int> both = {1, 2};\nboth.push_front(0);", "Open at both ends."],
    ],
  },
  {
    heading: "Sets and maps",
    examples: [
      ["set<int> sorted = {5, 1, 3, 1};", "Sorted, and without duplicates."],
      ["set<int, greater<int>> desc = {3, 1, 5};", "Sorted from big to small."],
      ["unordered_set<string> words;\nwords.insert(\"cpp\");\ncout << words.count(\"cpp\");", "Fast lookup for unique values."],
      ["map<string, int> ages;\nages[\"Mira\"] = 31;", "Look up a value by its key."],
      ["unordered_map<int, int> counts;\nfor (int value : {4, 2, 4}) counts[value]++;", "Count how often each value appears."],
    ],
  },
  {
    heading: "Constants and math",
    examples: [
      ["cout << INT_MIN << ' ' << INT_MAX;", "Smallest and largest int values."],
      ["cout << abs(4 - 9);", "Distance from zero."],
      ["cout << gcd(12, 18);", "Greatest common divisor."],
      ["int a = 12, b = 18;\ncout << (a / gcd(a, b)) * b;", "Least common multiple."],
    ],
  },
  {
    heading: "Your own functions",
    examples: [
      ["int sum(vector<int>& values) {\n  int total = 0;\n  for (int value : values) total += value;\n  return total;\n}", "Write it once, then call it."],
      ["auto isEven = [](int value) { return value % 2 == 0; };", "A small function in a variable."],
    ],
  },
];
