import type { Lesson } from "../types";

const TABLE_CHECK = "for (int value : table) cout << value << ' ';";

const createProbingLesson = (
  lesson: Pick<Lesson, "slug" | "title" | "summary" | "steps" | "cost" | "takeaways">,
): Lesson => ({ ...lesson, track: "Hashing", setup: "vector<int> table(7, -1);" });

export const HASHING_LESSONS: Lesson[] = [
  {
    slug: "chaining",
    title: "Chaining",
    summary: "Calculate where a value lives instead of searching for it.",
    track: "Hashing",
    setup: "vector<vector<int>> table(5);",
    steps: [
      {
        story: "What if a value could tell you where it is? With 5 threads, `value % 5` gives a number from 0 to 4. That is a hash function. Try it with 12.",
        task: "Create an `int` called `home` with `12 % 5`.",
        solution: "int home = 12 % 5;",
        check: "cout << home;",
        outcome: "12 lives in thread 2. You will always get the same answer, so you can find it again.",
      },
      {
        story: "Put it there.",
        task: "Add 12 to the thread `table[home]`.",
        solution: "table[home].push_back(12);",
        check: "cout << table[2][0];",
        outcome: "No search was needed.",
      },
      {
        story: "7 % 5 is 2 as well. Two values with the same home are a collision. With chaining, they simply share the thread.",
        task: "Write `insert(table, value)`, which adds the value to its thread unless it is already there.",
        starter: "void insert(vector<vector<int>>& table, int value) {\n  vector<int>& chain = table[value % table.size()];\n\n}",
        solution: "void insert(vector<vector<int>>& table, int value) {\n  vector<int>& chain = table[value % table.size()];\n  for (int other : chain) {\n    if (other == value) return;\n  }\n  chain.push_back(value);\n}",
        check: "vector<vector<int>> test(3); for (int value : {4, 7, 4, 9}) insert(test, value); for (auto& chain : test) { for (int value : chain) cout << value << ' '; cout << '|'; }",
        outcome: "Only one thread has to be checked, never the whole table.",
      },
      {
        story: "Insert a few values and see where they land.",
        task: "Insert 7, 3, 10 and 22 into `table`, in this order.",
        solution: "for (int value : {7, 3, 10, 22}) insert(table, value);",
        check: "for (auto& chain : table) { for (int value : chain) cout << value << ' '; cout << '|'; }",
        outcome: "Thread 2 holds three values now. If everything landed there, it would be as slow as a linear search.",
      },
      {
        story: "Looking something up works in the same way.",
        task: "Write `bool contains(table, value)`.",
        starter: "bool contains(vector<vector<int>>& table, int value) {\n\n  return false;\n}",
        solution: "bool contains(vector<vector<int>>& table, int value) {\n  for (int other : table[value % table.size()]) {\n    if (other == value) return true;\n  }\n  return false;\n}",
        check: "cout << contains(table, 22) << contains(table, 12) << contains(table, 17) << contains(table, 4);",
        outcome: "For 4, it only sees an empty thread and is done at once.",
      },
      {
        story: "`unordered_map` and `unordered_set` do this for you. They also add more threads when it gets crowded.",
        task: "Create an `unordered_map<int, int>` called `counts`, and count the values 4, 2 and 4 with `counts[value]++`.",
        solution: "unordered_map<int, int> counts;\nfor (int value : {4, 2, 4}) counts[value]++;",
        check: "cout << counts[4] << counts[2] << counts.size();",
        outcome: "Missing keys start at 0. The order inside isn't guaranteed. If you need one, use `map`.",
      },
    ],
    cost: {
      time: "O(1)",
      space: "O(n)",
      reason: "That is the average, as long as the values spread well. In the worst case, all values share one thread: O(n).",
    },
    takeaways: [
      { code: "value % table.size()", meaning: "The home of a value." },
      { code: "chain.push_back(value);", meaning: "Values with the same home share a thread." },
      { code: "counts[value]++", meaning: "Count with an `unordered_map`." },
    ],
  },
  createProbingLesson({
    slug: "linear-probing",
    title: "Linear probing",
    summary: "Is your spot taken? Try the next one.",
    steps: [
      {
        story: "This time there is one thread, and each spot holds one value. -1 means that a spot is free. The home of 10 is 10 % 7, which is 3.",
        task: "Put 10 into `table[10 % 7]`.",
        solution: "table[10 % 7] = 10;",
        check: TABLE_CHECK,
        outcome: "10 is at home.",
      },
      {
        story: "The home of 17 is 3 too, but that spot is taken. So go one spot further until you find a free one.",
        task: "Create `int spot = 17 % 7;`. While `table[spot]` isn't -1, set `spot` to `(spot + 1) % 7`.",
        solution: "int spot = 17 % 7;\nwhile (table[spot] != -1) spot = (spot + 1) % 7;",
        check: "cout << spot;",
        outcome: "Spot 4 is free. `% 7` brings you back to the start when you reach the end.",
      },
      {
        story: "Now as a function. It gives up after trying every spot once.",
        task: "Write `bool insert(table, value)`. It returns `false` when the table is full.",
        starter: "bool insert(vector<int>& table, int value) {\n  int size = table.size();\n  for (int step = 0; step < size; step++) {\n    int spot = (value + step) % size;\n\n  }\n  return false;\n}",
        solution: "bool insert(vector<int>& table, int value) {\n  int size = table.size();\n  for (int step = 0; step < size; step++) {\n    int spot = (value + step) % size;\n    if (table[spot] == -1) {\n      table[spot] = value;\n      return true;\n    }\n  }\n  return false;\n}",
        check: "vector<int> test(3, -1); cout << insert(test, 5) << insert(test, 8) << insert(test, 2) << insert(test, 1); for (int value : test) cout << value << ' ';",
        outcome: "`step` counts how far you are from home.",
      },
      {
        story: "Insert some values that all want the same corner.",
        task: "Insert 17, 24 and 4.",
        solution: "for (int value : {17, 24, 4}) insert(table, value);",
        check: TABLE_CHECK,
        outcome: "4 wanted spot 4, but ended up in spot 6. Taken spots grow into clusters, and clusters make everybody walk further.",
      },
      {
        story: "To find a value, walk the same way. When you reach a free spot, the value can't be further on.",
        task: "Write `int locate(table, value)`. It returns the spot, or -1.",
        starter: "int locate(vector<int>& table, int value) {\n  int size = table.size();\n  for (int step = 0; step < size; step++) {\n    int spot = (value + step) % size;\n\n  }\n  return -1;\n}",
        solution: "int locate(vector<int>& table, int value) {\n  int size = table.size();\n  for (int step = 0; step < size; step++) {\n    int spot = (value + step) % size;\n    if (table[spot] == value) return spot;\n    if (table[spot] == -1) return -1;\n  }\n  return -1;\n}",
        check: "cout << locate(table, 10) << locate(table, 4) << locate(table, 24) << locate(table, 11) << locate(table, 7);",
        outcome: "That is also why you can't just set a deleted value to -1: the walk would stop too early. Real tables mark it as “deleted” instead.",
      },
    ],
    cost: {
      time: "O(1)",
      space: "O(n)",
      reason: "That is the average while the table is at most about two thirds full. In a nearly full table, a walk can take O(n).",
    },
    takeaways: [
      { code: "(value + step) % size", meaning: "Home, then one spot further each time." },
      { code: "if (table[spot] == -1) return -1;", meaning: "A free spot ends the search." },
    ],
  }),
  createProbingLesson({
    slug: "quadratic-probing",
    title: "Quadratic probing",
    summary: "Jump further each time to get out of the crowd.",
    steps: [
      {
        story: "Linear probing builds clusters, because everybody tries the spot next door. Now jump 1, then 4, then 9 spots away from home. The values 3 and 10 both live at 3.",
        task: "Set `table[3]` to 3. Then put 10 one spot after its home.",
        solution: "table[3] = 3;\ntable[(10 + 1 * 1) % 7] = 10;",
        check: TABLE_CHECK,
        outcome: "The first jump is the same as before. The next ones aren't.",
      },
      {
        story: "17 lives at 3 as well. Spot 3 is taken, and so is spot 4. The second jump is 2 · 2 = 4 spots from home.",
        task: "Create an `int` called `spot` with `(17 + 2 * 2) % 7`.",
        solution: "int spot = (17 + 2 * 2) % 7;",
        check: "cout << spot;",
        outcome: "Spot 0, far away from the crowd.",
      },
      {
        story: "In the function, only one thing changes: `step` becomes `step * step`.",
        task: "Write `bool insert(table, value)` with quadratic jumps.",
        starter: "bool insert(vector<int>& table, int value) {\n  int size = table.size();\n  for (int step = 0; step < size; step++) {\n\n  }\n  return false;\n}",
        solution: "bool insert(vector<int>& table, int value) {\n  int size = table.size();\n  for (int step = 0; step < size; step++) {\n    int spot = (value + step * step) % size;\n    if (table[spot] == -1) {\n      table[spot] = value;\n      return true;\n    }\n  }\n  return false;\n}",
        check: "vector<int> test(7, -1); for (int value : {0, 7, 14, 21, 28}) cout << insert(test, value); for (int value : test) cout << value << ' ';",
        outcome: "The fifth value found no spot, although three were free. Quadratic jumps don't reach every spot.",
      },
      {
        story: "It is only certain to work while the table is at most half full and its size is a prime number, like 7.",
        task: "Insert 17 into `table`.",
        solution: "insert(table, 17);",
        check: TABLE_CHECK,
        outcome: "It landed in spot 0, as you calculated.",
      },
    ],
    cost: {
      time: "O(1)",
      space: "O(n)",
      reason: "That is the average. There are fewer clusters than with linear probing, but values with the same home still follow the same path.",
    },
    takeaways: [
      { code: "(value + step * step) % size", meaning: "Jumps of 1, 4, 9 and so on, counted from home." },
      { code: "table(7, -1)", meaning: "A prime size, and never more than half full." },
    ],
  }),
  createProbingLesson({
    slug: "double-hashing",
    title: "Double hashing",
    summary: "Give every value its own way of jumping.",
    steps: [
      {
        story: "With the other methods, values with the same home take the same path. So calculate a second number that says how far to jump: `5 - value % 5`. It is never 0, so everybody moves.",
        task: "Create `int jump` for the value 17 with `5 - 17 % 5`.",
        solution: "int jump = 5 - 17 % 5;",
        check: "cout << jump;",
        outcome: "17 jumps by 3. The value 10 has the same home, but it jumps by 5.",
      },
      {
        story: "Both numbers go into the same formula.",
        task: "Write `bool insert(table, value)`. It tries `(value + step * jump) % size`.",
        starter: "bool insert(vector<int>& table, int value) {\n  int size = table.size();\n  int jump = 5 - value % 5;\n  for (int step = 0; step < size; step++) {\n\n  }\n  return false;\n}",
        solution: "bool insert(vector<int>& table, int value) {\n  int size = table.size();\n  int jump = 5 - value % 5;\n  for (int step = 0; step < size; step++) {\n    int spot = (value + step * jump) % size;\n    if (table[spot] == -1) {\n      table[spot] = value;\n      return true;\n    }\n  }\n  return false;\n}",
        check: "vector<int> test(7, -1); for (int value : {3, 10, 17, 24, 31, 38, 45, 52}) cout << insert(test, value); for (int value : test) cout << value << ' ';",
        outcome: "All seven spots were filled, although every value had the same home. That works because 7 is a prime number.",
      },
      {
        story: "3, 10 and 17 all live at spot 3. See where they go.",
        task: "Insert 3, 10 and 17 into `table`.",
        solution: "for (int value : {3, 10, 17}) insert(table, value);",
        check: TABLE_CHECK,
        outcome: "10 went to spot 1 and 17 to spot 6. Same home, different paths, no cluster.",
      },
    ],
    cost: {
      time: "O(1)",
      space: "O(n)",
      reason: "That is the average. It spreads values best of the three methods, and costs one more calculation.",
    },
    takeaways: [
      { code: "5 - value % 5", meaning: "The jump, which is never 0." },
      { code: "(value + step * jump) % size", meaning: "Home, then one jump further each time." },
    ],
  }),
];
