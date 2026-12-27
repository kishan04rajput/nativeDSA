import type { Lesson } from "../types";

const SEARCH_STARTER = `int search(vector<int>& nums, int target) {
  int left = 0, right = (int)nums.size() - 1;
  while (left <= right) {
    int mid = left + (right - left) / 2;

  }
  return -1;
}`;

export const SEARCHING_LESSONS: Lesson[] = [
  {
    slug: "linear-search",
    title: "Linear search",
    summary: "Look at every bead until you find the right one.",
    track: "Searching",
    setup: `vector<int> nums = {7, 2, 9, 4, 6, 1};`,
    steps: [
      {
        story:
          "These beads are in no particular order. To find the 4, all you can do is start at one end and look at them one by one.",
        task: "Create an `int` called `i` that starts at 0.",
        solution: "int i = 0;",
        check: "cout << i;",
        outcome: "`i` is an index: it says which bead you are looking at. Counting starts at 0.",
      },
      {
        story: "The bead at `nums[i]` is a 7, which isn't the one you want. So you move on for as long as that is the case.",
        task: "Write a `while` loop that adds 1 to `i` until `nums[i]` is 4.",
        solution: "while (nums[i] != 4) i++;",
        check: "cout << i;",
        outcome:
          "Found it at index 3, after looking at four beads. But without a 4 in there, this loop would run past the end.",
      },
      {
        story:
          "A function works for any number, and also for numbers that aren't there. The usual answer for “not found” is -1.",
        task: "Write `linearSearch(nums, target)`. It returns the index of `target`, or -1.",
        starter: `int linearSearch(vector<int>& nums, int target) {

}`,
        solution: `int linearSearch(vector<int>& nums, int target) {
  for (int i = 0; i < (int)nums.size(); i++) {
    if (nums[i] == target) return i;
  }
  return -1;
}`,
        check:
          "vector<int> none; vector<int> twice = {5, 5}; cout << linearSearch(nums, 7) << linearSearch(nums, 1) << linearSearch(nums, 8) << linearSearch(none, 1) << linearSearch(twice, 5);",
        outcome: "The function checks the end by itself, so it never leaves the thread.",
      },
      {
        story: "The worst number to look for is one that isn't there. Watch how many beads get compared.",
        task: "Search for 8 and keep the answer in an `int` called `found`.",
        solution: "int found = linearSearch(nums, 8);",
        check: "cout << found;",
        outcome: "Every single bead was compared. With a million beads, that is a million looks.",
      },
      {
        story: "C++ has this built in. `find` returns an iterator, which points at a bead, or at `end()` when nothing matches.",
        task: "Use `find` to look for 9, and call the result `spot`.",
        solution: "auto spot = find(nums.begin(), nums.end(), 9);",
        check: "cout << spot - nums.begin();",
        outcome: "`spot` points at the 9. Subtract `nums.begin()` to turn it into an index.",
      },
    ],
    cost: {
      time: "O(n)",
      space: "O(1)",
      reason: "In the worst case it looks at every bead once. It only remembers one index.",
    },
    takeaways: [
      { code: "nums[i] == target", meaning: "Compare one bead at a time." },
      { code: "return -1;", meaning: "Say that nothing was found." },
      { code: "find(begin, end, value)", meaning: "The same search from the standard library." },
    ],
  },
  {
    slug: "binary-search",
    title: "Binary search",
    summary: "Cut a sorted thread in half until one bead is left.",
    track: "Searching",
    setup: `vector<int> nums = {1, 3, 5, 7, 9, 11, 13};`,
    steps: [
      {
        story:
          "These beads are sorted, and that changes everything: one look at the middle tells you which half can't hold your number. You are looking for 11.",
        task: "Mark both ends. Create `left` with 0 and `right` with the last index, 6.",
        solution: "int left = 0, right = nums.size() - 1;",
        check: "cout << left << ' ' << right;",
        outcome: "Everything from `left` to `right` is bright, because 11 could still be anywhere in there.",
      },
      {
        story: "Now pick the bead in the middle of the part that is still bright.",
        task: "Create `mid`, halfway between `left` and `right`.",
        solution: "int mid = left + (right - left) / 2;",
        check: "cout << mid;",
        outcome:
          "`mid` is 3, and `nums[3]` is 7. Writing `(left + right) / 2` works too, until the sum gets too big for an `int`.",
      },
      {
        story: "7 is smaller than 11. The beads are sorted, so everything up to `mid` is too small as well.",
        task: "Cut off the left half: move `left` to one after `mid`.",
        solution: "left = mid + 1;",
        check: "cout << left << ' ' << right;",
        outcome: "Half of the thread went dark with one comparison. You will never look at those beads again.",
      },
      {
        story: "Do the same again with the part that is left.",
        task: "Move `mid` to the middle of `left` and `right`.",
        solution: "mid = left + (right - left) / 2;",
        check: "cout << mid << ' ' << nums[mid];",
        outcome: "`nums[5]` is 11. Two looks were enough. One by one from the left, it would have been six.",
      },
      {
        story:
          "Now let a function do it. The loop goes on while the bright part has at least one bead. If it runs out of beads, the number isn't there.",
        task: "Finish `search`: return `mid` when it holds `target`, and cut off the wrong half otherwise.",
        starter: SEARCH_STARTER,
        solution: `int search(vector<int>& nums, int target) {
  int left = 0, right = (int)nums.size() - 1;
  while (left <= right) {
    int mid = left + (right - left) / 2;
    if (nums[mid] == target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
        check:
          "vector<int> none; vector<int> one = {4}; vector<int> two = {4, 6}; cout << search(nums, 1) << search(nums, 13) << search(nums, 7) << search(nums, 8) << search(nums, 0) << search(nums, 99) << search(none, 1) << search(one, 4) << search(two, 6) << search(two, 5);",
        outcome: "It finds every number, and it also stops when the number is missing.",
      },
      {
        story: "Watch it from the outside. This time the number is on the left side.",
        task: "Search for 3 and keep the answer in `found`.",
        solution: "int found = search(nums, 3);",
        check: "cout << found;",
        outcome: "Two looks. Each one cuts the bright part in half: 7 beads, then 3, and next it would be 1. A million beads need only 20 looks.",
      },
      {
        story:
          "The standard library has it too. `lower_bound` points at the first bead that isn't smaller than your number, even when the number itself is missing.",
        task: "Call `lower_bound` with 6 and name the result `spot`.",
        solution: "auto spot = lower_bound(nums.begin(), nums.end(), 6);",
        check: "cout << spot - nums.begin();",
        outcome: "There is no 6, so `spot` points at the 7. That is exactly where a 6 would have to go.",
      },
    ],
    cost: {
      time: "O(log n)",
      space: "O(1)",
      reason: "Every look removes half of the beads. The thread has to be sorted first.",
    },
    takeaways: [
      { code: "left + (right - left) / 2", meaning: "The middle, without an overflow." },
      { code: "left = mid + 1;", meaning: "Cut off the left half, together with `mid`." },
      { code: "while (left <= right)", meaning: "Go on while at least one bead is left." },
      { code: "lower_bound(begin, end, value)", meaning: "The first spot that isn't smaller." },
    ],
  },
];
