import type { Lesson } from "../types";

const NODE = `struct Node {
  int value;
  Node* left = nullptr;
  Node* right = nullptr;
  Node(int value) : value(value) {}
};
`;

const SMALL_TREE = `${NODE}Node* root = new Node(5);
root->left = new Node(3);
root->right = new Node(8);
root->left->left = new Node(1);
root->left->right = new Node(4);
root->right->right = new Node(9);`;

const PRINT_ORDER = "for (int value : order) cout << value << ' ';";

/** Prints a tree with its shape, so two different trees never look the same. */
const SHOW = "function<void(Node*)> show = [&](Node* node) { if (node == nullptr) { cout << '.'; return; } cout << '(' << node->value; show(node->left); show(node->right); cout << ')'; };";

export const TREES_LESSONS: Lesson[] = [
  {
    slug: "tree-traversals",
    title: "Tree traversals",
    summary: "Visit every bead of a tree, in four different orders.",
    track: "Trees",
    setup: `${SMALL_TREE}\nvector<int> order;`,
    steps: [
      {
        story: "A tree has a root at the top, and each bead has up to two children. To visit all of them, a function visits a bead and calls itself for its children. Inorder means: first the left side, then the bead itself, then the right side.",
        task: "Write `inorder(node, order)`, which adds the values to `order`.",
        starter: "void inorder(Node* node, vector<int>& order) {\n  if (node == nullptr) return;\n\n}",
        solution: "void inorder(Node* node, vector<int>& order) {\n  if (node == nullptr) return;\n  inorder(node->left, order);\n  order.push_back(node->value);\n  inorder(node->right, order);\n}",
        check: "vector<int> test; inorder(root, test); for (int value : test) cout << value << ' ';",
        outcome: "A missing child is `nullptr`, and there the recursion stops.",
      },
      {
        story: "Follow the marker through the tree.",
        task: "Call `inorder` with `root` and `order`.",
        solution: "inorder(root, order);",
        check: PRINT_ORDER,
        outcome: "1, 3, 4, 5, 8, 9: sorted! That happens because this tree keeps smaller values on the left. You will see more of that soon.",
      },
      {
        story: "Preorder visits the bead first, then the left side, then the right side.",
        task: "Write `preorder(node, order)`.",
        starter: "void preorder(Node* node, vector<int>& order) {\n  if (node == nullptr) return;\n\n}",
        solution: "void preorder(Node* node, vector<int>& order) {\n  if (node == nullptr) return;\n  order.push_back(node->value);\n  preorder(node->left, order);\n  preorder(node->right, order);\n}",
        check: "vector<int> test; preorder(root, test); for (int value : test) cout << value << ' ';",
        outcome: "The root always comes first. That is handy for copying a tree.",
      },
      {
        story: "Postorder visits the bead last, after both sides.",
        task: "Write `postorder(node, order)`.",
        starter: "void postorder(Node* node, vector<int>& order) {\n  if (node == nullptr) return;\n\n}",
        solution: "void postorder(Node* node, vector<int>& order) {\n  if (node == nullptr) return;\n  postorder(node->left, order);\n  postorder(node->right, order);\n  order.push_back(node->value);\n}",
        check: "vector<int> test; postorder(root, test); for (int value : test) cout << value << ' ';",
        outcome: "The root comes last. You need this order to delete a tree: children first.",
      },
      {
        story: "The fourth way goes level by level, from top to bottom. It needs no recursion. A queue remembers who is next.",
        task: "Write `levelOrder(root, order)`. Take a bead from the queue, and add its children at the back.",
        starter: "void levelOrder(Node* root, vector<int>& order) {\n  queue<Node*> line;\n  if (root != nullptr) line.push(root);\n  while (!line.empty()) {\n    Node* node = line.front();\n    line.pop();\n\n  }\n}",
        solution: "void levelOrder(Node* root, vector<int>& order) {\n  queue<Node*> line;\n  if (root != nullptr) line.push(root);\n  while (!line.empty()) {\n    Node* node = line.front();\n    line.pop();\n    order.push_back(node->value);\n    if (node->left != nullptr) line.push(node->left);\n    if (node->right != nullptr) line.push(node->right);\n  }\n}",
        check: "vector<int> test; levelOrder(root, test); levelOrder(nullptr, test); for (int value : test) cout << value << ' ';",
        outcome: "With a stack instead of a queue, it would go deep first.",
      },
      {
        story: "Watch the queue while the tree is visited.",
        task: "Empty `order` with `order.clear()`, then call `levelOrder` with `root` and `order`.",
        solution: "order.clear();\nlevelOrder(root, order);",
        check: PRINT_ORDER,
        outcome: "5, then 3 and 8, then 1, 4 and 9. The queue never held more than three beads.",
      },
    ],
    cost: {
      time: "O(n)",
      space: "O(h)",
      reason: "Every bead is visited once. h is the height of the tree, which is how many calls are open at the same time. The queue can hold a whole level.",
    },
    takeaways: [
      { code: "left, node, right", meaning: "Inorder. Sorted in a search tree." },
      { code: "node, left, right", meaning: "Preorder. The root comes first." },
      { code: "left, right, node", meaning: "Postorder. The root comes last." },
      { code: "queue<Node*> line;", meaning: "Level by level." },
    ],
  },
  {
    slug: "rebuild-a-tree",
    title: "Rebuild a tree",
    summary: "Two lists are enough to get the whole tree back.",
    track: "Trees",
    setup: `${NODE}vector<int> preorder = {5, 3, 1, 4, 8, 9};
vector<int> inorder = {1, 3, 4, 5, 8, 9};`,
    steps: [
      {
        story: "Somebody lost the tree, but kept its preorder and inorder. Preorder starts with the root. So who is it?",
        task: "Create an `int` called `top` with the first value of `preorder`.",
        solution: "int top = preorder[0];",
        check: "cout << top;",
        outcome: "5 is the root.",
      },
      {
        story: "In the inorder list, everything before the root belongs to its left side.",
        task: "Create an `int` called `middle` with the index of `top` in `inorder`. Use `find`, and subtract `inorder.begin()`.",
        solution: "int middle = find(inorder.begin(), inorder.end(), top) - inorder.begin();",
        check: "cout << middle;",
        outcome: "Three values on the left: 1, 3 and 4. Two on the right: 8 and 9. Each side is a smaller version of the same problem.",
      },
      {
        story: "`next` walks through the preorder list, because the next value there is always the next root. `left` and `right` say which part of the inorder list belongs to this side.",
        task: "Finish `build`: find the root in the inorder list, then build the left side, then the right side.",
        starter: "Node* build(vector<int>& preorder, vector<int>& inorder, int& next, int left, int right) {\n  if (left > right) return nullptr;\n  Node* node = new Node(preorder[next++]);\n  int middle = left;\n  while (inorder[middle] != node->value) middle++;\n\n  return node;\n}",
        solution: "Node* build(vector<int>& preorder, vector<int>& inorder, int& next, int left, int right) {\n  if (left > right) return nullptr;\n  Node* node = new Node(preorder[next++]);\n  int middle = left;\n  while (inorder[middle] != node->value) middle++;\n  node->left = build(preorder, inorder, next, left, middle - 1);\n  node->right = build(preorder, inorder, next, middle + 1, right);\n  return node;\n}",
        check: `${SHOW} int start = 0; vector<int> a = {2, 1, 3}, b = {1, 2, 3}, c = {1, 2, 3}; show(build(a, b, start, 0, 2)); start = 0; show(build(c, b, start, 0, 2));`,
        outcome: "The left side has to come first, because preorder lists it first. `next` is a reference, so all calls share it.",
      },
      {
        story: "Bright beads in `inorder` are the ones that the current call may use.",
        task: "Create `int next = 0;` and a `Node*` called `root` with the tree from index 0 to 5.",
        solution: "int next = 0;\nNode* root = build(preorder, inorder, next, 0, 5);",
        check: `${SHOW} show(root);`,
        outcome: "The tree is back. With only one of the lists, it wouldn't be clear which side a value belongs to.",
      },
    ],
    cost: {
      time: "O(n²)",
      space: "O(h)",
      reason: "Each bead searches for its place in the inorder list. An `unordered_map` with the positions makes it O(n), for O(n) more memory.",
    },
    takeaways: [
      { code: "preorder[next++]", meaning: "The next root." },
      { code: "left, middle - 1", meaning: "What belongs to the left side." },
    ],
  },
  {
    slug: "binary-search-tree",
    title: "Binary search tree",
    summary: "Smaller to the left, bigger to the right.",
    track: "Trees",
    setup: SMALL_TREE,
    steps: [
      {
        story: "In this tree, everything on the left of a bead is smaller, and everything on the right is bigger. So each look tells you where to go, like in binary search.",
        task: "Write `bool contains(Node* node, int value)`. Walk down with a loop.",
        starter: "bool contains(Node* node, int value) {\n  while (node != nullptr) {\n\n  }\n  return false;\n}",
        solution: "bool contains(Node* node, int value) {\n  while (node != nullptr) {\n    if (node->value == value) return true;\n    node = value < node->value ? node->left : node->right;\n  }\n  return false;\n}",
        check: "cout << contains(root, 4) << contains(root, 9) << contains(root, 5) << contains(root, 7) << contains(root, 0) << contains(nullptr, 1);",
        outcome: "Each step goes one level down, and leaves out the other side completely.",
      },
      {
        story: "A new value goes exactly where a search for it would have failed.",
        task: "Write `Node* insert(Node* node, int value)`. It returns the top of the changed tree.",
        starter: "Node* insert(Node* node, int value) {\n  if (node == nullptr) return new Node(value);\n\n  return node;\n}",
        solution: "Node* insert(Node* node, int value) {\n  if (node == nullptr) return new Node(value);\n  if (value < node->value) node->left = insert(node->left, value);\n  if (value > node->value) node->right = insert(node->right, value);\n  return node;\n}",
        check: `${SHOW} Node* test = nullptr; for (int value : {4, 2, 6, 2, 3}) test = insert(test, value); show(test);`,
        outcome: "Values that are already there change nothing.",
      },
      {
        story: "7 is bigger than 5, but smaller than 8.",
        task: "Insert 7 into `root`.",
        solution: "root = insert(root, 7);",
        check: `${SHOW} show(root);`,
        outcome: "It became the left child of 8.",
      },
      {
        story: "Removing is harder. A bead with one child is simply replaced by that child. A bead with two children takes the smallest value from its right side, and that one is removed there instead.",
        task: "Finish `erase`: handle the bead with two children.",
        starter: "Node* erase(Node* node, int value) {\n  if (node == nullptr) return nullptr;\n  if (value < node->value) node->left = erase(node->left, value);\n  else if (value > node->value) node->right = erase(node->right, value);\n  else if (node->left == nullptr || node->right == nullptr) {\n    Node* child = node->left ? node->left : node->right;\n    delete node;\n    return child;\n  } else {\n\n  }\n  return node;\n}",
        solution: "Node* erase(Node* node, int value) {\n  if (node == nullptr) return nullptr;\n  if (value < node->value) node->left = erase(node->left, value);\n  else if (value > node->value) node->right = erase(node->right, value);\n  else if (node->left == nullptr || node->right == nullptr) {\n    Node* child = node->left ? node->left : node->right;\n    delete node;\n    return child;\n  } else {\n    Node* smallest = node->right;\n    while (smallest->left != nullptr) smallest = smallest->left;\n    node->value = smallest->value;\n    node->right = erase(node->right, smallest->value);\n  }\n  return node;\n}",
        check: `${SHOW} for (int gone : {4, 2, 6, 5, 9}) { Node* test = nullptr; for (int value : {4, 2, 6, 1, 3, 5, 7}) test = insert(test, value); show(erase(test, gone)); }`,
        outcome: "The smallest value on the right is the next bigger one. So it fits in the place of the removed bead.",
      },
      {
        story: "The root has two children, so this is the hard case.",
        task: "Remove 5 from `root`.",
        solution: "root = erase(root, 5);",
        check: `${SHOW} show(root);`,
        outcome: "7 moved to the top, and the rule still holds everywhere.",
      },
      {
        story: "`set` is a search tree that is ready to use.",
        task: "Create a `set<int>` called `values` with 5, 3 and 8, then insert 4 and erase 5.",
        solution: "set<int> values = {5, 3, 8};\nvalues.insert(4);\nvalues.erase(5);",
        check: "for (int value : values) cout << value;",
        outcome: "`map` works in the same way, and stores a second value with each key.",
      },
    ],
    cost: {
      time: "O(h)",
      space: "O(h)",
      reason: "h is the height. For a well-shaped tree, that is about log n. If you insert sorted values, the tree becomes a chain with a height of n.",
    },
    takeaways: [
      { code: "value < node->value ? node->left : node->right", meaning: "One look decides the side." },
      { code: "while (smallest->left != nullptr)", meaning: "The smallest one is all the way to the left." },
      { code: "set<int>, map<string, int>", meaning: "Search trees from the standard library." },
    ],
  },
  {
    slug: "avl-tree",
    title: "AVL tree",
    summary: "A search tree that never leans too far.",
    track: "Trees",
    setup: `struct Node {
  int value;
  int height = 1;
  Node* left = nullptr;
  Node* right = nullptr;
  Node(int value) : value(value) {}
};
int heightOf(Node* node) {
  return node == nullptr ? 0 : node->height;
}
void update(Node* node) {
  node->height = 1 + max(heightOf(node->left), heightOf(node->right));
}
Node* root = new Node(1);
root->right = new Node(2);
root->right->right = new Node(3);
update(root->right);
update(root);`,
    steps: [
      {
        story: "1, 2 and 3 were inserted in order, and the tree became a chain. The second number in each bead is its height. An AVL tree allows the two sides of a bead to differ by at most 1. Here, the left side of the root has 0 and the right side has 2.",
        task: "Write `int balanceOf(Node* node)`: the height of the left side minus the height of the right side. `heightOf` already exists.",
        starter: "int balanceOf(Node* node) {\n\n}",
        solution: "int balanceOf(Node* node) {\n  return heightOf(node->left) - heightOf(node->right);\n}",
        check: "cout << balanceOf(root) << balanceOf(root->right) << balanceOf(root->right->right);",
        outcome: "The root has -2. Too heavy on the right.",
      },
      {
        story: "A rotation to the left repairs that: the right child moves up, and the old top becomes its left child. What was in between changes sides. `update` calculates the height of a bead again.",
        task: "Write `Node* rotateLeft(Node* top)`. It returns the new top.",
        starter: "Node* rotateLeft(Node* top) {\n  Node* riser = top->right;\n\n  update(top);\n  update(riser);\n  return riser;\n}",
        solution: "Node* rotateLeft(Node* top) {\n  Node* riser = top->right;\n  top->right = riser->left;\n  riser->left = top;\n  update(top);\n  update(riser);\n  return riser;\n}",
        check: "Node* test = new Node(2); test->left = new Node(1); test->right = new Node(4); test->right->left = new Node(3); test->right->right = new Node(5); test = rotateLeft(test); cout << test->value << test->left->value << test->left->right->value << test->left->left->value << test->right->value << test->height << test->left->height;",
        outcome: "`top` is updated first, because it is below `riser` now.",
      },
      {
        story: "Repair the chain.",
        task: "Rotate `root` to the left. The result is the new root.",
        solution: "root = rotateLeft(root);",
        check: "cout << root->value << root->left->value << root->right->value << root->height;",
        outcome: "2 is on top, and all values are still in search order.",
      },
      {
        story: "The other direction is a mirror image.",
        task: "Write `Node* rotateRight(Node* top)`.",
        starter: "Node* rotateRight(Node* top) {\n  Node* riser = top->left;\n\n  update(top);\n  update(riser);\n  return riser;\n}",
        solution: "Node* rotateRight(Node* top) {\n  Node* riser = top->left;\n  top->left = riser->right;\n  riser->right = top;\n  update(top);\n  update(riser);\n  return riser;\n}",
        check: "Node* test = new Node(4); test->right = new Node(5); test->left = new Node(2); test->left->left = new Node(1); test->left->right = new Node(3); test = rotateRight(test); cout << test->value << test->right->value << test->right->left->value << test->right->right->value << test->left->value << test->height << test->right->height;",
        outcome: "With these two, every tree can be repaired.",
      },
      {
        story: "Insert as in any search tree. On the way back up, check each bead. If the heavy child leans the other way, it has to be rotated first. So there are four cases.",
        task: "Finish `insert`. The two cases for the left side are there. Add the two for the right side.",
        starter: "Node* insert(Node* node, int value) {\n  if (node == nullptr) return new Node(value);\n  if (value < node->value) node->left = insert(node->left, value);\n  else node->right = insert(node->right, value);\n  update(node);\n  if (balanceOf(node) > 1) {\n    if (balanceOf(node->left) < 0) node->left = rotateLeft(node->left);\n    return rotateRight(node);\n  }\n\n  return node;\n}",
        solution: "Node* insert(Node* node, int value) {\n  if (node == nullptr) return new Node(value);\n  if (value < node->value) node->left = insert(node->left, value);\n  else node->right = insert(node->right, value);\n  update(node);\n  if (balanceOf(node) > 1) {\n    if (balanceOf(node->left) < 0) node->left = rotateLeft(node->left);\n    return rotateRight(node);\n  }\n  if (balanceOf(node) < -1) {\n    if (balanceOf(node->right) > 0) node->right = rotateRight(node->right);\n    return rotateLeft(node);\n  }\n  return node;\n}",
        check: `${SHOW} for (vector<int> values : vector<vector<int>>{{1, 2, 3, 4, 5, 6, 7}, {3, 1, 2}, {1, 3, 2}, {5, 4, 3, 2, 1}}) { Node* test = nullptr; for (int value : values) test = insert(test, value); show(test); }`,
        outcome: "Even seven sorted values give a perfect tree now.",
      },
      {
        story: "4 and 5 go to the right, and the 3 will lean too far.",
        task: "Insert 4 and then 5 into `root`.",
        solution: "root = insert(root, 4);\nroot = insert(root, 5);",
        check: `${SHOW} show(root);`,
        outcome: "Only a small part of the tree had to turn. `set` and `map` use red-black trees, a close relative with the same promise.",
      },
    ],
    cost: {
      time: "O(log n)",
      space: "O(log n)",
      reason: "The height can never get much bigger than log n. An insertion needs at most two rotations, and each one is O(1).",
    },
    takeaways: [
      { code: "balanceOf(node) < -1", meaning: "Too heavy on the right." },
      { code: "top->right = riser->left;", meaning: "What was in between changes sides." },
      { code: "rotateRight, then rotateLeft", meaning: "For a child that leans the other way." },
    ],
  },
];
