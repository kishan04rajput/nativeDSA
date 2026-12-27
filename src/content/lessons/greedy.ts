import type { Lesson } from "../types";

export const GREEDY_LESSONS: Lesson[] = [
  {
    slug: "fractional-knapsack",
    title: "Fractional knapsack",
    summary: "Fill a bag with the best value for its weight.",
    track: "Greedy choices",
    setup: `struct Item {
  int value;
  int weight;
};
vector<Item> items = {{60, 20}, {100, 25}, {50, 5}};
int room = 40;`,
    steps: [
      {
        story: "Each bead is a value and a weight. You may also take a part of an item, like half a bag of rice. What should go in first? Not the most valuable one, but the one with the most value for each kilo.",
        task: "Create a `double` called `worth` with the value per weight of the last item. Use `1.0 *` to get a number with a point.",
        solution: "double worth = 1.0 * items[2].value / items[2].weight;",
        check: "cout << worth;",
        outcome: "10 for each kilo. The others give 3 and 4. Without `1.0`, C++ would drop everything after the point.",
      },
      {
        story: "Sort the items by that number. `sort` takes a function that says who comes first.",
        task: "Sort `items` with a lambda, so that the most value per weight comes first.",
        solution: "sort(items.begin(), items.end(), [](Item a, Item b) {\n  return 1.0 * a.value / a.weight > 1.0 * b.value / b.weight;\n});",
        check: "for (Item item : items) cout << item.value << ' ';",
        outcome: "From now on, simply take what comes next.",
      },
      {
        story: "Take each item as long as there is room. For the last one, a part has to do.",
        task: "Write `double fill(vector<Item>& items, int room)`, for items that are already sorted. It returns the total value.",
        starter: "double fill(vector<Item>& items, int room) {\n  double total = 0;\n  for (Item item : items) {\n    int taken = min(item.weight, room);\n\n  }\n  return total;\n}",
        solution: "double fill(vector<Item>& items, int room) {\n  double total = 0;\n  for (Item item : items) {\n    int taken = min(item.weight, room);\n    total += 1.0 * item.value * taken / item.weight;\n    room -= taken;\n  }\n  return total;\n}",
        check: "cout << fill(items, 40) << ' ' << fill(items, 0) << ' ' << fill(items, 100) << ' ' << fill(items, 10);",
        outcome: "When the bag is full, `taken` is 0, and the rest adds nothing.",
      },
      {
        story: "Fill the bag.",
        task: "Create a `double` called `total` with `fill(items, room)`.",
        solution: "double total = fill(items, room);",
        check: "cout << total;",
        outcome: "180: the first two items, and half of the third. Always taking the best next piece is called greedy. Here, it is certain to give the best result.",
      },
    ],
    cost: {
      time: "O(n log n)",
      space: "O(1)",
      reason: "Sorting takes the most time. Filling the bag is one walk through the items.",
    },
    takeaways: [
      { code: "1.0 * value / weight", meaning: "What one kilo is worth." },
      { code: "min(item.weight, room)", meaning: "All of it, or what still fits." },
    ],
  },
  {
    slug: "activity-selection",
    title: "Activity selection",
    summary: "Fit as many meetings as possible into one room.",
    track: "Greedy choices",
    setup: "vector<pair<int, int>> meetings = {{5, 9}, {1, 2}, {3, 4}, {0, 6}, {5, 7}, {8, 9}};",
    steps: [
      {
        story: "Each bead is a meeting with its start and its end. Which one should come first? The one that ends first, because it leaves the most time for the others.",
        task: "Sort `meetings` by their end, which is `second`. Use a lambda.",
        solution: "sort(meetings.begin(), meetings.end(), [](pair<int, int> a, pair<int, int> b) {\n  return a.second < b.second;\n});",
        check: "for (auto& meeting : meetings) cout << meeting.second;",
        outcome: "The meeting that ends at 2 is first.",
      },
      {
        story: "Now remember when the room is free again.",
        task: "Create `int freeAt = 0;` and a `vector<pair<int, int>>` called `chosen`.",
        solution: "int freeAt = 0;\nvector<pair<int, int>> chosen;",
        check: "cout << freeAt << chosen.size();",
        outcome: "At the start, the room is free, and nothing is chosen.",
      },
      {
        story: "Go through the meetings in their new order. Take one if it doesn't start before the room is free.",
        task: "Write the loop. For each chosen meeting, add it to `chosen`, and set `freeAt` to its end.",
        solution: "for (auto [begin, finish] : meetings) {\n  if (begin >= freeAt) {\n    chosen.push_back({begin, finish});\n    freeAt = finish;\n  }\n}",
        check: "for (auto& meeting : chosen) cout << meeting.first << meeting.second << ' ';",
        outcome: "Four meetings, and no plan can fit in more.",
      },
      {
        story: "The same as a function that only counts.",
        task: "Write `int mostMeetings(vector<pair<int, int>> meetings)`. It sorts its own copy.",
        starter: "int mostMeetings(vector<pair<int, int>> meetings) {\n  sort(meetings.begin(), meetings.end(), [](pair<int, int> a, pair<int, int> b) {\n    return a.second < b.second;\n  });\n  int count = 0, freeAt = INT_MIN;\n\n  return count;\n}",
        solution: "int mostMeetings(vector<pair<int, int>> meetings) {\n  sort(meetings.begin(), meetings.end(), [](pair<int, int> a, pair<int, int> b) {\n    return a.second < b.second;\n  });\n  int count = 0, freeAt = INT_MIN;\n  for (auto [begin, finish] : meetings) {\n    if (begin >= freeAt) {\n      count++;\n      freeAt = finish;\n    }\n  }\n  return count;\n}",
        check: "cout << mostMeetings(meetings) << mostMeetings({}) << mostMeetings({{1, 9}, {2, 3}, {4, 5}}) << mostMeetings({{1, 2}, {2, 3}});",
        outcome: "Choosing the shortest one first, or the one that starts first, sounds good too. But both can miss the best plan.",
      },
    ],
    cost: {
      time: "O(n log n)",
      space: "O(1)",
      reason: "Sorting takes the most time. After that, one walk is enough.",
    },
    takeaways: [
      { code: "a.second < b.second", meaning: "Who ends first comes first." },
      { code: "begin >= freeAt", meaning: "It fits after the last one." },
    ],
  },
  {
    slug: "job-sequencing",
    title: "Job sequencing",
    summary: "Do the jobs that pay best before their deadline.",
    track: "Greedy choices",
    setup: `struct Job {
  char name;
  int deadline;
  int profit;
};
vector<Job> jobs = {{'a', 2, 60}, {'b', 1, 100}, {'c', 3, 20}, {'d', 2, 40}, {'e', 1, 20}};
vector<char> days(3, '-');`,
    steps: [
      {
        story: "Each job takes one day, has a deadline, and pays some money. There are three days. Look at the best paid jobs first.",
        task: "Sort `jobs` so that the highest `profit` comes first.",
        solution: "sort(jobs.begin(), jobs.end(), [](Job a, Job b) { return a.profit > b.profit; });",
        check: "cout << jobs[0].name << jobs[1].name << jobs[2].name;",
        outcome: "`b` pays 100, so it chooses its day first.",
      },
      {
        story: "On which day should a job go? As late as possible, because the early days are the ones that urgent jobs need. `b` has to be done on day 1, which is index 0.",
        task: "Put `'b'` into `days[0]`.",
        solution: "days[0] = 'b';",
        check: "for (char day : days) cout << day;",
        outcome: "Next is `a` with a deadline of 2. It goes to index 1.",
      },
      {
        story: "For every job, start at its deadline and look for a free day before it.",
        task: "Finish `plan(jobs, days)`, for sorted jobs. It returns the money you earn.",
        starter: "int plan(vector<Job>& jobs, vector<char>& days) {\n  int total = 0;\n  for (Job job : jobs) {\n    int latest = min(job.deadline, (int)days.size()) - 1;\n    for (int day = latest; day >= 0; day--) {\n\n    }\n  }\n  return total;\n}",
        solution: "int plan(vector<Job>& jobs, vector<char>& days) {\n  int total = 0;\n  for (Job job : jobs) {\n    int latest = min(job.deadline, (int)days.size()) - 1;\n    for (int day = latest; day >= 0; day--) {\n      if (days[day] == '-') {\n        days[day] = job.name;\n        total += job.profit;\n        break;\n      }\n    }\n  }\n  return total;\n}",
        check: "vector<char> test(3, '-'), two(2, '-'); cout << plan(jobs, test) << test[0] << test[1] << test[2] << plan(jobs, two) << two[0] << two[1];",
        outcome: "`break` stops looking as soon as a day was found. Without it, the job would fill every free day.",
      },
      {
        story: "Start with empty days, and watch who gets a place.",
        task: "Create `vector<char> week(3, '-');` and an `int` called `earned` with `plan(jobs, week)`.",
        solution: "vector<char> week(3, '-');\nint earned = plan(jobs, week);",
        check: "cout << earned << week[0] << week[1] << week[2];",
        outcome: "180, with `b`, `a` and `c`. `d` pays more than `c`, but its days were already taken by better jobs.",
      },
    ],
    cost: {
      time: "O(n · d)",
      space: "O(d)",
      reason: "d is the number of days, and each job may have to look at all of them. Sorting adds O(n log n). With union-find, finding a free day gets almost free.",
    },
    takeaways: [
      { code: "a.profit > b.profit", meaning: "The best paid job chooses first." },
      { code: "for (int day = latest; day >= 0; day--)", meaning: "As late as possible." },
    ],
  },
  {
    slug: "huffman-coding",
    title: "Huffman coding",
    summary: "Give short codes to the letters you use most.",
    track: "Greedy choices",
    setup: `struct Node {
  char letter;
  int count;
  Node* left = nullptr;
  Node* right = nullptr;
  Node(char letter, int count) : letter(letter), count(count) {}
};
struct Later {
  bool operator()(Node* a, Node* b) { return a->count > b->count; }
};`,
    steps: [
      {
        story: "Normally, every letter takes the same number of bits. But if `a` is used a lot and `d` hardly ever, `a` should get a shorter code. Start with one bead for each letter, with how often it is used. A `priority_queue` hands out the rarest one first, thanks to `Later`.",
        task: "Create `priority_queue<Node*, vector<Node*>, Later> rarest;` and push new nodes for `'a'` 9, `'b'` 5, `'c'` 2 and `'d'` 1.",
        solution: "priority_queue<Node*, vector<Node*>, Later> rarest;\nrarest.push(new Node('a', 9));\nrarest.push(new Node('b', 5));\nrarest.push(new Node('c', 2));\nrarest.push(new Node('d', 1));",
        check: "cout << rarest.size() << rarest.top()->letter;",
        outcome: "`d` is on top, because it is the rarest.",
      },
      {
        story: "Take the two rarest beads.",
        task: "Create `Node* first` with the top and pop it. Then do the same for `Node* second`.",
        solution: "Node* first = rarest.top();\nrarest.pop();\nNode* second = rarest.top();\nrarest.pop();",
        check: "cout << first->letter << second->letter << rarest.size();",
        outcome: "`d` and `c`. They will get the longest codes.",
      },
      {
        story: "Join them under a new bead. Its count is the sum of both, and it has no letter of its own.",
        task: "Create `Node* joined` with `new Node('*', first->count + second->count)`. Let `left` point to `first` and `right` to `second`, and push it.",
        solution: "Node* joined = new Node('*', first->count + second->count);\njoined->left = first;\njoined->right = second;\nrarest.push(joined);",
        check: "cout << joined->count << joined->left->letter << joined->right->letter << rarest.size();",
        outcome: "Four beads became three. Repeat this until one is left.",
      },
      {
        story: "Now for the rest.",
        task: "Write a `while` loop that joins the two rarest ones, as long as `rarest` has more than one bead.",
        solution: "while (rarest.size() > 1) {\n  Node* one = rarest.top();\n  rarest.pop();\n  Node* two = rarest.top();\n  rarest.pop();\n  Node* both = new Node('*', one->count + two->count);\n  both->left = one;\n  both->right = two;\n  rarest.push(both);\n}",
        check: "cout << rarest.size() << rarest.top()->count << rarest.top()->right->letter << rarest.top()->left->right->letter;",
        outcome: "One tree. `a` is right below the top, and `d` is at the very bottom.",
      },
      {
        story: "The path to a letter is its code: 0 for left, 1 for right.",
        task: "Finish `collect(node, code, codes)`. It adds a 0 or a 1 on the way down.",
        starter: "void collect(Node* node, string code, map<char, string>& codes) {\n  if (node->left == nullptr) {\n    codes[node->letter] = code;\n    return;\n  }\n\n}",
        solution: "void collect(Node* node, string code, map<char, string>& codes) {\n  if (node->left == nullptr) {\n    codes[node->letter] = code;\n    return;\n  }\n  collect(node->left, code + \"0\", codes);\n  collect(node->right, code + \"1\", codes);\n}",
        check: "map<char, string> test; collect(rarest.top(), \"\", test); for (auto& entry : test) cout << entry.first << entry.second << ' ';",
        outcome: "Only the beads at the bottom have letters. So no code is the beginning of another one.",
      },
      {
        story: "Collect the codes.",
        task: "Create a `map<char, string>` called `codes`, and fill it with `collect`, starting with an empty text.",
        solution: "map<char, string> codes;\ncollect(rarest.top(), \"\", codes);",
        check: "for (auto& entry : codes) cout << entry.first << entry.second << ' ';",
        outcome: "`a` needs one bit, `d` needs three. The whole text takes 28 bits instead of 34. ZIP files and JPEG pictures use this idea.",
      },
    ],
    cost: {
      time: "O(n log n)",
      space: "O(n)",
      reason: "n is the number of different letters. There are n - 1 joins, and each one uses the heap a few times.",
    },
    takeaways: [
      { code: "priority_queue<Node*, vector<Node*>, Later>", meaning: "A heap with your own order." },
      { code: "one->count + two->count", meaning: "Two rare beads become one." },
      { code: "code + \"0\"", meaning: "Left is 0, right is 1." },
    ],
  },
];
