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
      ["for (int value : nums) cout << value << ' ';", "Print every bead."],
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
      ["deque<int> both = {1, 2};\nboth.push_front(0);", "Open at both ends."],
    ],
  },
  {
    heading: "Sets and maps",
    examples: [
      ["set<int> sorted = {5, 1, 3, 1};", "Sorted, and without duplicates."],
      ["map<string, int> ages;\nages[\"Mira\"] = 31;", "Look up a value by its key."],
      ["unordered_map<int, int> counts;\nfor (int value : {4, 2, 4}) counts[value]++;", "Count how often each value appears."],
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
