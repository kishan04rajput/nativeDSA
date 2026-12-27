import type { Hints } from "@/scene/hints";
import type { Lesson } from "../types";

const HEAP: Hints = { heap: { drawing: "heap" } };
const PRINT_HEAP = "for (int value : heap) cout << value << ' ';";

export const HEAPS_LESSONS: Lesson[] = [
  {
    slug: "heap-insert",
    title: "Insert into a heap",
    summary: "A new bead climbs until its parent is bigger.",
    track: "Heaps",
    setup: "vector<int> heap = {9, 7, 5, 3, 1};",
    hints: HEAP,
    steps: [
      {
        story: "In a heap, no child is bigger than its parent. So the biggest value is always on top. The tree is stored in a `vector`, level by level. A new bead goes to the end first.",
        task: "Add 8 at the end of `heap`.",
        solution: "heap.push_back(8);",
        check: PRINT_HEAP,
        outcome: "The tree has no gaps, but 8 is bigger than its parent, 5.",
      },
      {
        story: "The parent of index `i` is at `(i - 1) / 2`.",
        task: "Create `int i = 5;` and an `int` called `parent` with the index of its parent.",
        solution: "int i = 5;\nint parent = (i - 1) / 2;",
        check: "cout << parent;",
        outcome: "Index 2. It works for both children, because whole numbers drop the rest.",
      },
      {
        story: "8 is too big to be a child of 5.",
        task: "Swap the two beads.",
        solution: "swap(heap[i], heap[parent]);",
        check: PRINT_HEAP,
        outcome: "Now its parent is 9, which is bigger. So the climb is over.",
      },
      {
        story: "A bead can climb all the way to the top.",
        task: "Write `insert(heap, value)`.",
        starter: "void insert(vector<int>& heap, int value) {\n  heap.push_back(value);\n  int i = heap.size() - 1;\n\n}",
        solution: "void insert(vector<int>& heap, int value) {\n  heap.push_back(value);\n  int i = heap.size() - 1;\n  while (i > 0 && heap[(i - 1) / 2] < heap[i]) {\n    swap(heap[(i - 1) / 2], heap[i]);\n    i = (i - 1) / 2;\n  }\n}",
        check: "vector<int> test; for (int value : {3, 1, 4, 1, 5, 9, 2}) insert(test, value); for (int value : test) cout << value << ' ';",
        outcome: "`i > 0` stops at the top, which has no parent.",
      },
      {
        story: "10 is bigger than everything else in here.",
        task: "Insert 10 into `heap`.",
        solution: "insert(heap, 10);",
        check: PRINT_HEAP,
        outcome: "Two swaps for seven beads. With a million beads, it would be at most 19.",
      },
    ],
    cost: {
      time: "O(log n)",
      space: "O(1)",
      reason: "The bead climbs at most one level at a time, and a tree without gaps has about log n levels.",
    },
    takeaways: [
      { code: "(i - 1) / 2", meaning: "The parent of index i." },
      { code: "heap.push_back(value);", meaning: "Start at the end, so there are no gaps." },
    ],
  },
  {
    slug: "heap-extract",
    title: "Take the top off a heap",
    summary: "Remove the biggest bead and close the gap.",
    track: "Heaps",
    setup: "vector<int> heap = {9, 7, 8, 3, 1, 5};",
    hints: HEAP,
    steps: [
      {
        story: "The biggest bead is easy to find, because it's on top. But removing it leaves a hole. The last bead can fill it without breaking the tree.",
        task: "Create an `int` called `biggest` with `heap[0]`. Then copy the last bead to the top, and remove the last one.",
        solution: "int biggest = heap[0];\nheap[0] = heap.back();\nheap.pop_back();",
        check: `cout << biggest << ": "; ${PRINT_HEAP}`,
        outcome: "The 5 is on top now, but its children are bigger.",
      },
      {
        story: "So it has to sink. It swaps with its bigger child, here the 8.",
        task: "Swap `heap[0]` with `heap[2]`.",
        solution: "swap(heap[0], heap[2]);",
        check: PRINT_HEAP,
        outcome: "If the 7 had moved up, it would be the parent of the 8. That would break the rule.",
      },
      {
        story: "Now as a function. The left child of `i` is at `2 * i + 1`, and the right one comes after it.",
        task: "Finish `extract(heap)`, which returns the biggest value and lets the new top sink.",
        starter: "int extract(vector<int>& heap) {\n  int biggest = heap[0];\n  heap[0] = heap.back();\n  heap.pop_back();\n  int size = heap.size(), i = 0;\n  while (2 * i + 1 < size) {\n    int child = 2 * i + 1;\n\n    i = child;\n  }\n  return biggest;\n}",
        solution: "int extract(vector<int>& heap) {\n  int biggest = heap[0];\n  heap[0] = heap.back();\n  heap.pop_back();\n  int size = heap.size(), i = 0;\n  while (2 * i + 1 < size) {\n    int child = 2 * i + 1;\n    if (child + 1 < size && heap[child + 1] > heap[child]) child++;\n    if (heap[i] >= heap[child]) break;\n    swap(heap[i], heap[child]);\n    i = child;\n  }\n  return biggest;\n}",
        check: "vector<int> test = {9, 8, 7, 5, 6, 1, 2}; while (!test.empty()) { cout << extract(test) << ':'; for (int value : test) cout << value; cout << ' '; }",
        outcome: "`child + 1 < size` makes sure that there is a right child.",
      },
      {
        story: "Take out the next one.",
        task: "Set `biggest` to `extract(heap)`.",
        solution: "biggest = extract(heap);",
        check: `cout << biggest << ": "; ${PRINT_HEAP}`,
        outcome: "Do this until the heap is empty, and the values come out from big to small. That is heap sort.",
      },
    ],
    cost: {
      time: "O(log n)",
      space: "O(1)",
      reason: "Reading the biggest value is O(1). Removing it lets one bead sink through at most log n levels.",
    },
    takeaways: [
      { code: "heap[0] = heap.back();", meaning: "The last bead fills the hole." },
      { code: "heap[child + 1] > heap[child]", meaning: "Pick the bigger child." },
    ],
  },
  {
    slug: "build-a-heap",
    title: "Build a heap",
    summary: "Turn any thread into a heap, faster than you'd think.",
    track: "Heaps",
    setup: "vector<int> heap = {2, 6, 4, 9, 3, 8};",
    hints: HEAP,
    steps: [
      {
        story: "You could insert the beads one by one. But it's quicker to leave them where they are and repair the tree from below. Beads without children are fine already. The last one with a child is at `heap.size() / 2 - 1`.",
        task: "Create an `int` called `last` with that index.",
        solution: "int last = heap.size() / 2 - 1;",
        check: "cout << last;",
        outcome: "Index 2, the 4. Its child is 8. Half of the beads need no work at all.",
      },
      {
        story: "Every bead with children has to sink to its place.",
        task: "Write `siftDown(heap, i)`, which lets the bead at `i` sink.",
        starter: "void siftDown(vector<int>& heap, int i) {\n  int size = heap.size();\n  while (2 * i + 1 < size) {\n    int child = 2 * i + 1;\n\n  }\n}",
        solution: "void siftDown(vector<int>& heap, int i) {\n  int size = heap.size();\n  while (2 * i + 1 < size) {\n    int child = 2 * i + 1;\n    if (child + 1 < size && heap[child + 1] > heap[child]) child++;\n    if (heap[i] >= heap[child]) return;\n    swap(heap[i], heap[child]);\n    i = child;\n  }\n}",
        check: "vector<int> test = {1, 9, 8, 7, 6, 5, 4}; siftDown(test, 0); for (int value : test) cout << value; siftDown(test, 6); for (int value : test) cout << value;",
        outcome: "The same sinking as when you take the top off.",
      },
      {
        story: "Go from the last parent up to the root. That way, both sides below a bead are heaps already when it sinks.",
        task: "Loop from `last` down to 0, and call `siftDown(heap, i)`.",
        solution: "for (int i = last; i >= 0; i--) siftDown(heap, i);",
        check: PRINT_HEAP,
        outcome: "The 9 is on top.",
      },
      {
        story: "`priority_queue` does all of this for you. By default, the biggest value is on top. For the smallest one, add two more types.",
        task: "Create `priority_queue<int, vector<int>, greater<int>> smallest;` and push 5, 2 and 7.",
        solution: "priority_queue<int, vector<int>, greater<int>> smallest;\nfor (int value : {5, 2, 7}) smallest.push(value);",
        check: "cout << smallest.top() << smallest.size();",
        outcome: "2 is on top. You will need exactly this for shortest paths.",
      },
    ],
    cost: {
      time: "O(n)",
      space: "O(1)",
      reason: "Most beads are near the bottom and hardly sink at all. Added up, that is O(n), while inserting one by one can take O(n log n).",
    },
    takeaways: [
      { code: "heap.size() / 2 - 1", meaning: "The last bead with a child." },
      { code: "priority_queue<int>", meaning: "The biggest value on top." },
      { code: "greater<int>", meaning: "The smallest value on top." },
    ],
  },
];
