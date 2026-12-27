import type { Hints } from "@/scene/hints";
import type { Lesson } from "../types";

const PRINT_NUMS = "for (int value : nums) cout << value << ' ';";

/** Sorts a few awkward threads and prints them, without touching the ones on the stage. */
const createSortCheck = (call: string) => `vector<vector<int>> tests = {{}, {1}, {2, 1}, {3, 3, 1, 2}, {5, 4, 3, 2, 1, 0}, {1, 2, 3}, {4, 9, 4, 7, 0, 9, 2}};
for (vector<int> test : tests) {
  ${call}
  for (int value : test) cout << value << ' ';
  cout << '|';
}`;

/** After a few rounds, the beads at the end are where they belong. */
const DONE_AT_END: Hints = {
  nums: {
    done: (read, length) => {
      const round = read("round");
      return round === null ? null : [length - round, length - 1];
    },
  },
};

const DONE_AT_START: Hints = {
  nums: {
    done: (read) => {
      const start = read("round");
      return start === null ? null : [0, start - 1];
    },
  },
};

const HEAP: Hints = {
  nums: {
    drawing: "heap",
    active: (read, length) => {
      const size = read("size");
      return size === null ? null : [0, Math.min(size, length) - 1];
    },
    done: (read, length) => {
      const size = read("size");
      return size === null ? null : [size, length - 1];
    },
  },
};

export const SORTING_LESSONS: Lesson[] = [
  {
    slug: "bubble-sort",
    title: "Bubble sort",
    summary: "Swap neighbours until nobody is in the wrong order.",
    track: "Sorting",
    setup: "vector<int> nums = {5, 1, 8, 2, 4, 3};",
    hints: DONE_AT_END,
    steps: [
      {
        story: "The idea is small: look at two neighbours, and swap them when the left one is bigger. Start with the 5 and the 1.",
        task: "If `nums[0]` is bigger than `nums[1]`, `swap` them.",
        solution: "if (nums[0] > nums[1]) swap(nums[0], nums[1]);",
        check: PRINT_NUMS,
        outcome: "The two beads traded places. `swap` needs no third variable from you.",
      },
      {
        story: "Now do the same for every pair of neighbours, from left to right. Keep an eye on the 8.",
        task: "Write a loop with `i` that compares `nums[i]` with `nums[i + 1]` along the whole thread, and swaps when needed.",
        solution: `for (int i = 0; i + 1 < (int)nums.size(); i++) {
  if (nums[i] > nums[i + 1]) swap(nums[i], nums[i + 1]);
}`,
        check: PRINT_NUMS,
        outcome: "The 8 rose to the end like a bubble. After one round, the biggest bead is always in its final place.",
      },
      {
        story:
          "Every round puts one more bead in place, so each round can stop a bit earlier. If a round swaps nothing, everything is sorted.",
        task: "Write `bubbleSort(nums)`. Count the rounds with `round`, and stop early when nothing was swapped.",
        starter: `void bubbleSort(vector<int>& nums) {
  int n = nums.size();
  for (int round = 0; round < n; round++) {
    bool swapped = false;

    if (!swapped) return;
  }
}`,
        solution: `void bubbleSort(vector<int>& nums) {
  int n = nums.size();
  for (int round = 0; round < n; round++) {
    bool swapped = false;
    for (int i = 0; i + 1 < n - round; i++) {
      if (nums[i] > nums[i + 1]) {
        swap(nums[i], nums[i + 1]);
        swapped = true;
      }
    }
    if (!swapped) return;
  }
}`,
        check: createSortCheck("bubbleSort(test);"),
        outcome: "`n - round` leaves out the beads that are already in place.",
      },
      {
        story: "Beads with a ring are finished. Watch the rings grow from the right.",
        task: "Sort `nums` with your function.",
        solution: "bubbleSort(nums);",
        check: PRINT_NUMS,
        outcome: "Sorted. Most of the work was comparing the same beads again and again, which is why this gets slow.",
      },
    ],
    cost: {
      time: "O(n²)",
      space: "O(1)",
      reason: "Up to n rounds with up to n comparisons each. A thread that is already sorted takes one round, so O(n).",
    },
    takeaways: [
      { code: "swap(nums[i], nums[i + 1])", meaning: "Neighbours trade places." },
      { code: "i + 1 < n - round", meaning: "Skip what earlier rounds finished." },
      { code: "if (!swapped) return;", meaning: "No swap means that it's sorted." },
    ],
  },
  {
    slug: "selection-sort",
    title: "Selection sort",
    summary: "Find the smallest bead, put it in front, repeat.",
    track: "Sorting",
    setup: "vector<int> nums = {6, 3, 8, 1, 5};",
    hints: DONE_AT_START,
    steps: [
      {
        story: "How would you sort a few cards by hand? Many people look for the smallest one and put it in front. Begin by assuming that the first bead is the smallest.",
        task: "Create an `int` called `smallest` that holds the index 0.",
        solution: "int smallest = 0;",
        check: "cout << smallest;",
        outcome: "`smallest` remembers a position instead of a value. You need the position to swap later.",
      },
      {
        story: "Now challenge it with every other bead.",
        task: "Loop from 1 to the end. Whenever `nums[i]` is smaller than `nums[smallest]`, set `smallest` to `i`.",
        solution: `for (int i = 1; i < (int)nums.size(); i++) {
  if (nums[i] < nums[smallest]) smallest = i;
}`,
        check: "cout << smallest;",
        outcome: "The 1 at index 3 won. You had to look at every bead to be sure.",
      },
      {
        story: "The smallest bead belongs in front.",
        task: "Swap `nums[0]` with the smallest bead.",
        solution: "swap(nums[0], nums[smallest]);",
        check: PRINT_NUMS,
        outcome: "One bead is in its final place, after a single swap.",
      },
      {
        story: "Repeat that for the rest of the thread. In each `round`, the search starts one bead further to the right.",
        task: "Write `selectionSort(nums)`.",
        starter: `void selectionSort(vector<int>& nums) {
  int n = nums.size();
  for (int round = 0; round + 1 < n; round++) {
    int smallest = round;

  }
}`,
        solution: `void selectionSort(vector<int>& nums) {
  int n = nums.size();
  for (int round = 0; round + 1 < n; round++) {
    int smallest = round;
    for (int i = round + 1; i < n; i++) {
      if (nums[i] < nums[smallest]) smallest = i;
    }
    swap(nums[round], nums[smallest]);
  }
}`,
        check: createSortCheck("selectionSort(test);"),
        outcome: "It never needs more than one swap in a round.",
      },
      {
        story: "Watch the finished beads grow from the left this time.",
        task: "Sort `nums` with your function.",
        solution: "selectionSort(nums);",
        check: PRINT_NUMS,
        outcome: "Few swaps, many comparisons. That is a good trade when moving a value is expensive.",
      },
    ],
    cost: {
      time: "O(n²)",
      space: "O(1)",
      reason: "It always compares everything with the rest, even when the thread is already sorted. It makes fewer than n swaps.",
    },
    takeaways: [
      { code: "smallest = i;", meaning: "Remember where the smallest one is." },
      { code: "swap(nums[round], nums[smallest])", meaning: "One swap puts one bead in place." },
    ],
  },
  {
    slug: "insertion-sort",
    title: "Insertion sort",
    summary: "Pick up one bead and slide it into its place.",
    track: "Sorting",
    setup: "vector<int> nums = {2, 5, 9, 4, 7};",
    steps: [
      {
        story: "The first three beads are already in order: 2, 5, 9. The 4 has to go somewhere between them. Pick it up first.",
        task: "Copy `nums[3]` into an `int` called `key`.",
        solution: "int key = nums[3];",
        check: "cout << key;",
        outcome: "The 4 is safe in `key`, so its spot on the thread may be overwritten.",
      },
      {
        story: "Now look to the left of that spot, starting with the 9.",
        task: "Create `i` with the index just before 3.",
        solution: "int i = 2;",
        check: "cout << i;",
        outcome: "`i` walks to the left while the beads are bigger than 4.",
      },
      {
        story: "Every bead that is bigger than `key` moves one spot to the right. That makes room.",
        task: "While `i` is at least 0 and `nums[i]` is bigger than `key`, copy `nums[i]` to `nums[i + 1]` and lower `i`.",
        solution: `while (i >= 0 && nums[i] > key) {
  nums[i + 1] = nums[i];
  i--;
}`,
        check: `cout << i << ": "; ${PRINT_NUMS}`,
        outcome: "The 5 is there twice now, but one of them is only a leftover. `i` stopped at the 2, which is smaller than 4.",
      },
      {
        story: "The free spot is right after `i`.",
        task: "Put `key` into it.",
        solution: "nums[i + 1] = key;",
        check: PRINT_NUMS,
        outcome: "2, 4, 5, 9: the front part is sorted again, and one bead longer.",
      },
      {
        story: "Do that for every bead, starting with the second one. A single bead is always sorted.",
        task: "Write `insertionSort(nums)`.",
        starter: `void insertionSort(vector<int>& nums) {
  for (int next = 1; next < (int)nums.size(); next++) {
    int key = nums[next];
    int i = next - 1;

  }
}`,
        solution: `void insertionSort(vector<int>& nums) {
  for (int next = 1; next < (int)nums.size(); next++) {
    int key = nums[next];
    int i = next - 1;
    while (i >= 0 && nums[i] > key) {
      nums[i + 1] = nums[i];
      i--;
    }
    nums[i + 1] = key;
  }
}`,
        check: createSortCheck("insertionSort(test);"),
        outcome: "`i >= 0` has to come first. Otherwise the loop would read `nums[-1]`.",
      },
      {
        story: "Only the 7 is still out of place, so this will be quick.",
        task: "Sort `nums` with your function.",
        solution: "insertionSort(nums);",
        check: PRINT_NUMS,
        outcome: "Beads that were nearly sorted took hardly any work. That is where this one shines.",
      },
    ],
    cost: {
      time: "O(n²)",
      space: "O(1)",
      reason: "In the worst case every bead slides past all the others. When the thread is nearly sorted, it is close to O(n).",
    },
    takeaways: [
      { code: "int key = nums[next];", meaning: "Pick the bead up before its spot is overwritten." },
      { code: "nums[i + 1] = nums[i];", meaning: "Make room by moving bigger beads to the right." },
      { code: "i >= 0 && nums[i] > key", meaning: "Check the index before you use it." },
    ],
  },
  {
    slug: "shell-sort",
    title: "Shell sort",
    summary: "Insertion sort with big jumps first.",
    track: "Sorting",
    setup: "vector<int> nums = {9, 7, 8, 3, 2, 1};",
    steps: [
      {
        story: "Insertion sort is slow when small beads are far to the right, because they move one spot at a time. So let them jump. Start with half of the length.",
        task: "Create an `int` called `gap` that is half the size of `nums`.",
        solution: "int gap = nums.size() / 2;",
        check: "cout << gap;",
        outcome: "`gap` is 3. Beads that are three spots apart now count as neighbours.",
      },
      {
        story: "Compare each bead with the one `gap` spots before it.",
        task: "Loop `i` from `gap` to the end, and swap `nums[i - gap]` with `nums[i]` when the left one is bigger.",
        solution: `for (int i = gap; i < (int)nums.size(); i++) {
  if (nums[i - gap] > nums[i]) swap(nums[i - gap], nums[i]);
}`,
        check: PRINT_NUMS,
        outcome: "Three swaps, and all the small beads are in the left half already.",
      },
      {
        story: "Now repeat with smaller gaps. When the gap is 1, it is exactly insertion sort, but most of the work is already done.",
        task: "Write `shellSort(nums)`. Halve `gap` each time until it is 0.",
        starter: `void shellSort(vector<int>& nums) {
  int n = nums.size();
  for (int gap = n / 2; gap > 0; gap /= 2) {
    for (int next = gap; next < n; next++) {
      int key = nums[next];
      int i = next - gap;

    }
  }
}`,
        solution: `void shellSort(vector<int>& nums) {
  int n = nums.size();
  for (int gap = n / 2; gap > 0; gap /= 2) {
    for (int next = gap; next < n; next++) {
      int key = nums[next];
      int i = next - gap;
      while (i >= 0 && nums[i] > key) {
        nums[i + gap] = nums[i];
        i -= gap;
      }
      nums[i + gap] = key;
    }
  }
}`,
        check: createSortCheck("shellSort(test);"),
        outcome: "Compare it with insertion sort: every 1 became `gap`.",
      },
      {
        story: "A new thread shows both gaps at work.",
        task: "Create `vector<int> more = {6, 5, 4, 3, 2, 1};` and sort it with `shellSort`.",
        solution: "vector<int> more = {6, 5, 4, 3, 2, 1};\nshellSort(more);",
        check: "for (int value : more) cout << value << ' ';",
        outcome: "The jumps of 3 did the heavy lifting, and the last round only had to tidy up.",
      },
    ],
    cost: {
      time: "O(n²)",
      space: "O(1)",
      reason: "That is the worst case for halving gaps. In practice it is much faster than insertion sort, and better gap lists lower the limit.",
    },
    takeaways: [
      { code: "gap /= 2", meaning: "Take smaller jumps each round." },
      { code: "nums[i + gap] = nums[i];", meaning: "Move by a whole gap instead of one spot." },
    ],
  },
  {
    slug: "merge-sort",
    title: "Merge sort",
    summary: "Split the thread in two, sort both, zip them together.",
    track: "Sorting",
    setup: "vector<int> nums = {5, 2, 8, 1, 9, 3};",
    steps: [
      {
        story: "Sorting a short thread is easier than sorting a long one. So cut this one in the middle.",
        task: "Create an `int` called `middle` with half the size of `nums`.",
        solution: "int middle = nums.size() / 2;",
        check: "cout << middle;",
        outcome: "`middle` is 3. The left half gets the beads before that index, and the right half gets the rest.",
      },
      {
        story: "A `vector` can be filled from a part of another one: give it an iterator to the start and one to the end.",
        task: "Create a `vector<int>` called `leftHalf` from `nums.begin()` to `nums.begin() + middle`.",
        solution: "vector<int> leftHalf(nums.begin(), nums.begin() + middle);",
        check: "for (int value : leftHalf) cout << value << ' ';",
        outcome: "A second thread, with copies of the first three beads. The end isn't included, as always in C++.",
      },
      {
        story: "The other half works the same way.",
        task: "Create `rightHalf` with the beads from `middle` to the end.",
        solution: "vector<int> rightHalf(nums.begin() + middle, nums.end());",
        check: "for (int value : rightHalf) cout << value << ' ';",
        outcome: "Two separate threads. This copy is the extra memory that merge sort needs.",
      },
      {
        story: "Zipping only works when both halves are sorted. Use the built-in `sort` for now, and replace it with your own soon.",
        task: "Sort `leftHalf` and `rightHalf`.",
        solution: "sort(leftHalf.begin(), leftHalf.end());\nsort(rightHalf.begin(), rightHalf.end());",
        check: "for (int value : leftHalf) cout << value << ' '; for (int value : rightHalf) cout << value << ' ';",
        outcome: "Now the smallest bead overall must be at the front of one of the two threads.",
      },
      {
        story: "Compare the two front beads, take the smaller one, and move on in that thread. When one thread runs out, take what is left of the other.",
        task: "Write `mergeHalves`, which fills `nums` from both halves.",
        starter: `void mergeHalves(vector<int>& nums, vector<int>& leftHalf, vector<int>& rightHalf) {
  int i = 0, j = 0;
  for (int k = 0; k < (int)nums.size(); k++) {

  }
}`,
        solution: `void mergeHalves(vector<int>& nums, vector<int>& leftHalf, vector<int>& rightHalf) {
  int i = 0, j = 0;
  for (int k = 0; k < (int)nums.size(); k++) {
    bool isRightEmpty = j == (int)rightHalf.size();
    if (isRightEmpty || (i < (int)leftHalf.size() && leftHalf[i] <= rightHalf[j])) {
      nums[k] = leftHalf[i++];
    } else {
      nums[k] = rightHalf[j++];
    }
  }
}`,
        check: `vector<int> a = {1, 4, 4}, b = {2}, c(4), empty, d = {7, 8}, e(2);
mergeHalves(c, a, b);
for (int value : c) cout << value << ' ';
mergeHalves(e, empty, d);
for (int value : e) cout << value << ' ';
mergeHalves(e, d, empty);
for (int value : e) cout << value << ' ';`,
        outcome: "`<=` prefers the left thread when both are equal. That keeps equal beads in their old order.",
      },
      {
        story: "Watch the beads travel from the two threads back to `nums`.",
        task: "Call `mergeHalves` with `nums`, `leftHalf` and `rightHalf`.",
        solution: "mergeHalves(nums, leftHalf, rightHalf);",
        check: PRINT_NUMS,
        outcome: "Sorted, with only one look at each front bead.",
      },
      {
        story: "One thing is left: who sorts the halves? Merge sort itself. It keeps cutting until a thread has one bead, because one bead is always sorted.",
        task: "Write `mergeSort(nums)`. It splits, calls itself for both halves, and merges them.",
        starter: `void mergeSort(vector<int>& nums) {
  if (nums.size() < 2) return;
  int middle = nums.size() / 2;
  vector<int> leftHalf(nums.begin(), nums.begin() + middle);
  vector<int> rightHalf(nums.begin() + middle, nums.end());

}`,
        solution: `void mergeSort(vector<int>& nums) {
  if (nums.size() < 2) return;
  int middle = nums.size() / 2;
  vector<int> leftHalf(nums.begin(), nums.begin() + middle);
  vector<int> rightHalf(nums.begin() + middle, nums.end());
  mergeSort(leftHalf);
  mergeSort(rightHalf);
  mergeHalves(nums, leftHalf, rightHalf);
}`,
        check: createSortCheck("mergeSort(test);"),
        outcome: "Without the first line, it would cut forever.",
      },
      {
        story: "The line at the top shows which calls are open. Follow how deep it goes, and how it comes back.",
        task: "Create `vector<int> more = {7, 3, 6, 1};` and sort it with `mergeSort`.",
        solution: "vector<int> more = {7, 3, 6, 1};\nmergeSort(more);",
        check: "for (int value : more) cout << value << ' ';",
        outcome: "First it only cuts, then it only zips. `stable_sort` from the standard library makes the same promise: equal values keep their order.",
      },
    ],
    cost: {
      time: "O(n log n)",
      space: "O(n)",
      reason: "The thread can be halved about log n times, and every level merges all n beads once. The halves need memory of their own.",
    },
    takeaways: [
      { code: "vector<int> leftHalf(begin, begin + middle)", meaning: "Copy a part of a thread." },
      { code: "if (nums.size() < 2) return;", meaning: "One bead is already sorted, so stop here." },
      { code: "leftHalf[i] <= rightHalf[j]", meaning: "Take the smaller front bead, and the left one when equal." },
    ],
  },
  {
    slug: "quick-sort",
    title: "Quick sort",
    summary: "Put one bead in place, with smaller ones on its left.",
    track: "Sorting",
    setup: "vector<int> nums = {7, 2, 9, 1, 8, 5};",
    steps: [
      {
        story: "Choose one bead as the pivot. Everything smaller goes to its left, everything else to its right. Then the pivot is exactly where it belongs.",
        task: "Copy the last bead into an `int` called `pivot`.",
        solution: "int pivot = nums.back();",
        check: "cout << pivot;",
        outcome: "The pivot is 5. Any bead would do, and the last one is easy to reach.",
      },
      {
        story: "You need to know where the smaller beads end. At first there are none.",
        task: "Create an `int` called `border` with 0.",
        solution: "int border = 0;",
        check: "cout << border;",
        outcome: "Everything before `border` is smaller than the pivot. That is true from now on.",
      },
      {
        story: "Go through all beads except the pivot. A smaller one swaps to the border, and the border moves on.",
        task: "Write the loop: when `nums[i]` is smaller than `pivot`, swap it with `nums[border]` and add 1 to `border`.",
        solution: `for (int i = 0; i + 1 < (int)nums.size(); i++) {
  if (nums[i] < pivot) {
    swap(nums[i], nums[border]);
    border++;
  }
}`,
        check: `cout << border << ": "; ${PRINT_NUMS}`,
        outcome: "2 and 1 are in front, and `border` is 2.",
      },
      {
        story: "The pivot belongs right at the border.",
        task: "Swap `nums[border]` with the last bead.",
        solution: "swap(nums[border], nums.back());",
        check: PRINT_NUMS,
        outcome: "The 5 is at index 2 for good. The left and the right side can now be sorted separately, without a merge.",
      },
      {
        story: "The function works on the part from `low` to `high`, so it needs no extra thread.",
        task: "Write `quickSort(nums, low, high)`. After placing the pivot, it calls itself for both sides.",
        starter: `void quickSort(vector<int>& nums, int low, int high) {
  if (low >= high) return;
  int pivot = nums[high];
  int border = low;

}`,
        solution: `void quickSort(vector<int>& nums, int low, int high) {
  if (low >= high) return;
  int pivot = nums[high];
  int border = low;
  for (int i = low; i < high; i++) {
    if (nums[i] < pivot) {
      swap(nums[i], nums[border]);
      border++;
    }
  }
  swap(nums[border], nums[high]);
  quickSort(nums, low, border - 1);
  quickSort(nums, border + 1, high);
}`,
        check: createSortCheck("quickSort(test, 0, (int)test.size() - 1);"),
        outcome: "`border - 1` and `border + 1` leave the pivot out, because it never moves again.",
      },
      {
        story: "Each call only cares about its own part, so the rest goes dark.",
        task: "Sort the whole thread: call `quickSort` from 0 to 5.",
        solution: "quickSort(nums, 0, 5);",
        check: PRINT_NUMS,
        outcome: "All of it happened on a single thread.",
      },
      {
        story: "In real programs you call `sort`. It is based on quick sort, and switches to other methods when that would get slow. It can also sort the other way round.",
        task: "Sort `nums` from big to small with `sort` and `greater<int>()`.",
        solution: "sort(nums.begin(), nums.end(), greater<int>());",
        check: PRINT_NUMS,
        outcome: "The third argument decides who comes first. A lambda of your own works there as well.",
      },
    ],
    cost: {
      time: "O(n log n)",
      space: "O(log n)",
      reason: "That is the average, when pivots split the thread well. If the pivot is always the biggest bead, as in a sorted thread, it takes O(n²). The memory is for open calls.",
    },
    takeaways: [
      { code: "int pivot = nums[high];", meaning: "Choose the bead to put in place." },
      { code: "swap(nums[i], nums[border++])", meaning: "Collect the smaller beads in front." },
      { code: "sort(begin, end, greater<int>())", meaning: "The built-in sort, from big to small." },
    ],
  },
  {
    slug: "heap-sort",
    title: "Heap sort",
    summary: "Build a tree with the biggest bead on top, and take it off.",
    track: "Sorting",
    setup: "vector<int> nums = {4, 10, 3, 5, 1, 8};",
    hints: HEAP,
    steps: [
      {
        story: "This is still one `vector`, drawn as a tree. The children of index `i` are at `2 * i + 1` and `2 * i + 2`. In a heap, no child is bigger than its parent. Here, the 10 breaks that rule.",
        task: "Create an `int` called `child` with the index of the left child of index 0.",
        solution: "int child = 2 * 0 + 1;",
        check: "cout << child;",
        outcome: "Index 1 holds the 10. The tree needs no pointers, because the index says who belongs to whom.",
      },
      {
        story: "A bead that is too small sinks: it swaps with its bigger child until no child is bigger.",
        task: "Write `siftDown(nums, root, size)`. Only the first `size` beads belong to the heap.",
        starter: `void siftDown(vector<int>& nums, int root, int size) {
  while (2 * root + 1 < size) {
    int child = 2 * root + 1;

  }
}`,
        solution: `void siftDown(vector<int>& nums, int root, int size) {
  while (2 * root + 1 < size) {
    int child = 2 * root + 1;
    if (child + 1 < size && nums[child + 1] > nums[child]) child++;
    if (nums[root] >= nums[child]) return;
    swap(nums[root], nums[child]);
    root = child;
  }
}`,
        check: `vector<vector<int>> tests = {{1, 5, 9, 2}, {3, 9, 5, 4, 8}, {1, 2}, {7}};
for (vector<int> test : tests) {
  siftDown(test, 0, test.size());
  for (int value : test) cout << value << ' ';
  siftDown(test, 0, 1);
}
vector<int> part = {1, 2, 9};
siftDown(part, 0, 2);
cout << part[0] << part[2];`,
        outcome: "It has to be the bigger child. Otherwise the smaller one would end up above its bigger sibling.",
      },
      {
        story: "To build a heap, let every parent sink, starting with the last one. The last parent is at `nums.size() / 2 - 1`.",
        task: "Loop `i` from the last parent down to 0, and call `siftDown(nums, i, nums.size())`.",
        solution: `for (int i = nums.size() / 2 - 1; i >= 0; i--) {
  siftDown(nums, i, nums.size());
}`,
        check: PRINT_NUMS,
        outcome: "The 10 is on top. That is all a heap promises: the biggest one is first.",
      },
      {
        story: "The biggest bead belongs at the end of the thread. Swap it there, and don't count it any more.",
        task: "Swap `nums[0]` with `nums[5]`, then call `siftDown` for index 0 with a size of 5.",
        solution: "swap(nums[0], nums[5]);\nsiftDown(nums, 0, 5);",
        check: PRINT_NUMS,
        outcome: "10 is in its final place, and the next biggest one is on top.",
      },
      {
        story: "Do that until the heap has one bead left.",
        task: "Write `heapSort(nums)`: build the heap, then take the top off again and again.",
        starter: `void heapSort(vector<int>& nums) {
  for (int i = (int)nums.size() / 2 - 1; i >= 0; i--) {
    siftDown(nums, i, nums.size());
  }

}`,
        solution: `void heapSort(vector<int>& nums) {
  for (int i = (int)nums.size() / 2 - 1; i >= 0; i--) {
    siftDown(nums, i, nums.size());
  }
  for (int size = (int)nums.size() - 1; size > 0; size--) {
    swap(nums[0], nums[size]);
    siftDown(nums, 0, size);
  }
}`,
        check: createSortCheck("heapSort(test);"),
        outcome: "The heap shrinks from the right while the sorted part grows.",
      },
      {
        story: "Dark beads with a ring have left the heap.",
        task: "Sort `nums` with your function.",
        solution: "heapSort(nums);",
        check: PRINT_NUMS,
        outcome: "No extra thread, and no bad case like quick sort has. The standard library offers the parts as `make_heap` and `sort_heap`.",
      },
    ],
    cost: {
      time: "O(n log n)",
      space: "O(1)",
      reason: "Each of the n beads sinks at most log n levels. Building the heap takes only O(n).",
    },
    takeaways: [
      { code: "2 * i + 1", meaning: "The left child. The right one is next to it." },
      { code: "nums.size() / 2 - 1", meaning: "The last bead that has a child." },
      { code: "make_heap(begin, end)", meaning: "Builds a heap for you." },
    ],
  },
  {
    slug: "counting-sort",
    title: "Counting sort",
    summary: "Sort without comparing anything.",
    track: "Sorting",
    setup: "vector<int> nums = {3, 1, 4, 1, 0, 3};",
    steps: [
      {
        story: "All of these beads are between 0 and 4. When there are only a few possible values, you can count them instead of comparing them.",
        task: "Create a `vector<int>` called `counts` with 5 zeros.",
        solution: "vector<int> counts(5, 0);",
        check: "for (int count : counts) cout << count << ' ';",
        outcome: "One counter for each possible value. The index is the value.",
      },
      {
        story: "Go through `nums` once and count.",
        task: "For each `value` in `nums`, add 1 to `counts[value]`.",
        solution: "for (int value : nums) counts[value]++;",
        check: "for (int count : counts) cout << count << ' ';",
        outcome: "One 0, two 1s, no 2, two 3s and one 4. That is everything you need to know.",
      },
      {
        story: "Now write the values back in order, each one as often as it was counted. `position` says where the next one goes.",
        task: "Create `position` with 0. Then fill `nums` again from `counts`.",
        solution: `int position = 0;
for (int value = 0; value < 5; value++) {
  for (int copy = 0; copy < counts[value]; copy++) {
    nums[position++] = value;
  }
}`,
        check: PRINT_NUMS,
        outcome: "Sorted, and no two beads were ever compared.",
      },
      {
        story: "For any thread, the biggest value says how many counters are needed. Negative numbers don't work, because they can't be an index.",
        task: "Write `countingSort(nums)`. Find the biggest value with `max_element`.",
        starter: `void countingSort(vector<int>& nums) {
  if (nums.empty()) return;
  int biggest = *max_element(nums.begin(), nums.end());

}`,
        solution: `void countingSort(vector<int>& nums) {
  if (nums.empty()) return;
  int biggest = *max_element(nums.begin(), nums.end());
  vector<int> counts(biggest + 1, 0);
  for (int value : nums) counts[value]++;
  int position = 0;
  for (int value = 0; value <= biggest; value++) {
    for (int copy = 0; copy < counts[value]; copy++) {
      nums[position++] = value;
    }
  }
}`,
        check: createSortCheck("countingSort(test);"),
        outcome: "Great for ages or grades, bad for prices in the millions: that would need millions of counters.",
      },
    ],
    cost: {
      time: "O(n + k)",
      space: "O(k)",
      reason: "k is the number of possible values. It reads n beads and k counters once each.",
    },
    takeaways: [
      { code: "counts[value]++", meaning: "The value itself is the index." },
      { code: "*max_element(begin, end)", meaning: "The biggest value. The star follows the iterator." },
    ],
  },
  {
    slug: "radix-sort",
    title: "Radix sort",
    summary: "Sort by the last digit, then the next, then the next.",
    track: "Sorting",
    setup: "vector<int> nums = {52, 31, 9, 12, 38, 21};",
    steps: [
      {
        story: "Big numbers would need too many counters. But every number is made of digits, and there are only ten of those. Prepare one bucket for each digit.",
        task: "Create a `vector<vector<int>>` called `buckets` with 10 empty threads.",
        solution: "vector<vector<int>> buckets(10);",
        check: "cout << buckets.size() << buckets[9].size();",
        outcome: "Ten empty threads, for the digits 0 to 9.",
      },
      {
        story: "Start with the last digit. `value % 10` gives it to you.",
        task: "Put each `value` of `nums` into the bucket of its last digit.",
        solution: "for (int value : nums) buckets[value % 10].push_back(value);",
        check: "for (auto& bucket : buckets) { for (int value : bucket) cout << value << ' '; cout << '|'; }",
        outcome: "31 and 21 share a bucket, and so do 52 and 12. They stay in the order in which they came.",
      },
      {
        story: "Collect the beads again, bucket by bucket.",
        task: "Create `position` with 0, and write all buckets back into `nums`.",
        solution: `int position = 0;
for (auto& bucket : buckets) {
  for (int value : bucket) nums[position++] = value;
}`,
        check: PRINT_NUMS,
        outcome: "Sorted by the last digit only: 31, 21, 52, 12, 38, 9. Next would be the tens.",
      },
      {
        story: "`place` is 1 for the last digit, 10 for the tens, and so on. `value / place % 10` picks that digit.",
        task: "Write `radixSort(nums)`. Go on while the biggest number still has a digit at `place`.",
        starter: `void radixSort(vector<int>& nums) {
  if (nums.empty()) return;
  int biggest = *max_element(nums.begin(), nums.end());
  for (int place = 1; biggest / place > 0; place *= 10) {
    vector<vector<int>> buckets(10);

  }
}`,
        solution: `void radixSort(vector<int>& nums) {
  if (nums.empty()) return;
  int biggest = *max_element(nums.begin(), nums.end());
  for (int place = 1; biggest / place > 0; place *= 10) {
    vector<vector<int>> buckets(10);
    for (int value : nums) {
      buckets[value / place % 10].push_back(value);
    }
    int position = 0;
    for (auto& bucket : buckets) {
      for (int value : bucket) nums[position++] = value;
    }
  }
}`,
        check: `${createSortCheck("radixSort(test);")}
vector<int> large = {170, 45, 75, 90, 802, 24, 2, 66};
radixSort(large);
for (int value : large) cout << value << ' ';`,
        outcome: "Every round keeps the order of the round before. Without that, the last digits would be forgotten.",
      },
      {
        story: "The ones are already in order, but the function starts from the beginning anyway.",
        task: "Sort `nums` with your function.",
        solution: "radixSort(nums);",
        check: PRINT_NUMS,
        outcome: "Two digits, two rounds. The number of beads doesn't change that.",
      },
    ],
    cost: {
      time: "O(d · (n + 10))",
      space: "O(n + 10)",
      reason: "d is the number of digits of the biggest number. Each round puts every bead into a bucket and takes it out again.",
    },
    takeaways: [
      { code: "value / place % 10", meaning: "One digit of a number." },
      { code: "vector<vector<int>> buckets(10);", meaning: "Ten empty threads." },
    ],
  },
  {
    slug: "bucket-sort",
    title: "Bucket sort",
    summary: "Spread the beads over buckets that are easy to sort.",
    track: "Sorting",
    setup: "vector<double> nums = {0.42, 0.91, 0.35, 0.12, 0.55, 0.08};",
    steps: [
      {
        story: "These beads are spread evenly between 0 and 1. If you know roughly where a value belongs, you can put it there right away. Use four buckets.",
        task: "Create a `vector<vector<double>>` called `buckets` with 4 empty threads.",
        solution: "vector<vector<double>> buckets(4);",
        check: "cout << buckets.size() << buckets[3].size();",
        outcome: "The first bucket is for values below 0.25, the next one for values below 0.5, and so on.",
      },
      {
        story: "Multiply a value by 4 and drop what is after the point. That is its bucket.",
        task: "Put each `value` into `buckets[(int)(value * 4)]`.",
        solution: "for (double value : nums) buckets[(int)(value * 4)].push_back(value);",
        check: "for (auto& bucket : buckets) { for (double value : bucket) cout << value << ' '; cout << '|'; }",
        outcome: "No bucket has more than two beads, and every bead in a bucket is smaller than those in the next one.",
      },
      {
        story: "Small buckets are quick to sort.",
        task: "Sort every bucket with `sort`. Use `auto&`, so the bucket itself changes and not a copy.",
        solution: "for (auto& bucket : buckets) sort(bucket.begin(), bucket.end());",
        check: "for (auto& bucket : buckets) { for (double value : bucket) cout << value << ' '; cout << '|'; }",
        outcome: "Read the buckets from top to bottom: that is already the answer.",
      },
      {
        story: "Now put it all together.",
        task: "Write `bucketSort(nums)` with as many buckets as there are beads. All values are at least 0 and below 1.",
        starter: `void bucketSort(vector<double>& nums) {
  int n = nums.size();
  vector<vector<double>> buckets(n);

}`,
        solution: `void bucketSort(vector<double>& nums) {
  int n = nums.size();
  vector<vector<double>> buckets(n);
  for (double value : nums) {
    buckets[(int)(value * n)].push_back(value);
  }
  int position = 0;
  for (auto& bucket : buckets) {
    sort(bucket.begin(), bucket.end());
    for (double value : bucket) nums[position++] = value;
  }
}`,
        check: `vector<vector<double>> tests = {{}, {0.5}, {0.9, 0.1}, {0.3, 0.31, 0.32, 0.1}, {0.99, 0, 0.5, 0.5}};
for (vector<double> test : tests) {
  bucketSort(test);
  for (double value : test) cout << value << ' ';
  cout << '|';
}`,
        outcome: "With one bucket per bead, most buckets hold about one bead.",
      },
      {
        story: "See how the beads fly into their buckets and back.",
        task: "Sort `nums` with your function.",
        solution: "bucketSort(nums);",
        check: PRINT_NUMS.replace("int", "double"),
        outcome: "It only works this well when the values are spread evenly. If all of them land in one bucket, nothing is gained.",
      },
    ],
    cost: {
      time: "O(n)",
      space: "O(n)",
      reason: "That is the average for values that are spread evenly. In the worst case everything lands in one bucket, and sorting that one decides: O(n log n) with `sort`.",
    },
    takeaways: [
      { code: "(int)(value * n)", meaning: "Turns a value from 0 to 1 into a bucket number." },
      { code: "for (auto& bucket : buckets)", meaning: "With `&` you change the original." },
    ],
  },
];
