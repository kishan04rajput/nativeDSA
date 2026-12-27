import type { Lesson } from "../types";

export const RECURSION_LESSONS: Lesson[] = [
  {
    slug: "factorial",
    title: "Factorial and the call stack",
    summary: "A function that calls itself, and knows when to stop.",
    track: "Recursion",
    setup: "",
    steps: [
      {
        story: "The factorial of 4 is 4 · 3 · 2 · 1. You can also say: it is 4 times the factorial of 3. A function that uses itself like this is recursive. But it needs a case where it stops.",
        task: "Write `long long factorial(int n)`. It returns 1 when `n` is 1 or less, and `n * factorial(n - 1)` otherwise.",
        starter: "long long factorial(int n) {\n\n}",
        solution: "long long factorial(int n) {\n  if (n <= 1) return 1;\n  return n * factorial(n - 1);\n}",
        check: "cout << factorial(0) << ' ' << factorial(1) << ' ' << factorial(5) << ' ' << factorial(20);",
        outcome: "`long long` is needed, because factorials grow fast. From 13 on, they no longer fit in an `int`.",
      },
      {
        story: "The line above the beads shows which calls are open. Each one has its own `n`.",
        task: "Create a `long long` called `result` with the factorial of 4.",
        solution: "long long result = factorial(4);",
        check: "cout << result;",
        outcome: "First four calls opened, each waiting for the next. Then the answers came back: 1, 2, 6, 24.",
      },
      {
        story: "Open calls sit on top of each other like plates, and each one takes memory. That pile is the call stack. A loop doesn't need it.",
        task: "Create `product` as a `long long` with 1, and multiply it with every `i` from 2 to 4.",
        solution: "long long product = 1;\nfor (int i = 2; i <= 4; i++) product *= i;",
        check: "cout << product;",
        outcome: "The same answer without a pile. Recursion pays off when the problem splits into parts, like a tree.",
      },
    ],
    cost: {
      time: "O(n)",
      space: "O(n)",
      reason: "There is one call for each number down to 1, and all of them are open at the same time.",
    },
    takeaways: [
      { code: "if (n <= 1) return 1;", meaning: "The case that ends the recursion." },
      { code: "n * factorial(n - 1)", meaning: "A smaller version of the same problem." },
    ],
  },
  {
    slug: "tower-of-hanoi",
    title: "Tower of Hanoi",
    summary: "Move a tower by trusting your own function.",
    track: "Recursion",
    setup: "vector<vector<int>> pegs = {{3, 2, 1}, {}, {}};",
    hints: { pegs: { drawing: "grid", rows: ["A", "B", "C"] } },
    steps: [
      {
        story: "Three discs lie on peg A, with the smallest one on top, which is the right end here. You may move one disc at a time, and never put a bigger disc on a smaller one. Peg A is `pegs[0]`.",
        task: "Write `moveDisc(pegs, from, to)`. It takes the last disc of one peg and puts it on the other.",
        starter: "void moveDisc(vector<vector<int>>& pegs, int from, int to) {\n\n}",
        solution: "void moveDisc(vector<vector<int>>& pegs, int from, int to) {\n  pegs[to].push_back(pegs[from].back());\n  pegs[from].pop_back();\n}",
        check: "vector<vector<int>> test = {{2, 1}, {}, {}}; moveDisc(test, 0, 2); cout << test[0].size() << test[2][0]; moveDisc(test, 2, 1); cout << test[1][0] << test[2].size();",
        outcome: "`back()` reads the last bead, and `pop_back()` removes it.",
      },
      {
        story: "To move three discs from A to C, the two small ones have to be out of the way, on B. How do you move two discs? With the same function. You only need to trust it.",
        task: "Write `hanoi(pegs, count, from, to, spare)`: move `count - 1` discs to `spare`, move one disc to `to`, then bring the others from `spare` to `to`.",
        starter: "void hanoi(vector<vector<int>>& pegs, int count, int from, int to, int spare) {\n  if (count == 0) return;\n\n}",
        solution: "void hanoi(vector<vector<int>>& pegs, int count, int from, int to, int spare) {\n  if (count == 0) return;\n  hanoi(pegs, count - 1, from, spare, to);\n  moveDisc(pegs, from, to);\n  hanoi(pegs, count - 1, spare, to, from);\n}",
        check: "vector<vector<int>> test = {{4, 3, 2, 1}, {}, {}}; hanoi(test, 4, 0, 2, 1); cout << test[0].size() << test[1].size(); for (int disc : test[2]) cout << disc;",
        outcome: "In the first call, C is the spare peg. In the second one, it is A.",
      },
      {
        story: "Lean back and watch.",
        task: "Move all 3 discs from peg 0 to peg 2, with peg 1 as the spare one.",
        solution: "hanoi(pegs, 3, 0, 2, 1);",
        check: "cout << pegs[0].size() << pegs[1].size(); for (int disc : pegs[2]) cout << disc;",
        outcome: "Seven moves, and there is no shorter way. Each extra disc doubles the work and adds one.",
      },
    ],
    cost: {
      time: "O(2ⁿ)",
      space: "O(n)",
      reason: "n discs need 2ⁿ - 1 moves. For 20 discs, that is more than a million.",
    },
    takeaways: [
      { code: "if (count == 0) return;", meaning: "No discs, nothing to do." },
      { code: "hanoi(pegs, count - 1, from, spare, to)", meaning: "Solve the smaller tower first." },
    ],
  },
  {
    slug: "n-queens",
    title: "N-Queens",
    summary: "Try something, notice the mistake, take it back.",
    track: "Recursion",
    setup: "vector<vector<char>> board(4, vector<char>(4, '.'));",
    hints: { board: { drawing: "grid", quietText: "." } },
    steps: [
      {
        story: "Put four queens on a 4 × 4 board so that no two of them share a row, a column or a diagonal. Put one in each row, from top to bottom. Then you only need to look at the rows above.",
        task: "Write `isSafe(board, row, column)`. It returns `false` when a queen `'Q'` above is in the same column or on a diagonal.",
        starter: "bool isSafe(vector<vector<char>>& board, int row, int column) {\n  int n = board.size();\n  for (int up = 1; up <= row; up++) {\n    int left = column - up, right = column + up;\n\n  }\n  return true;\n}",
        solution: "bool isSafe(vector<vector<char>>& board, int row, int column) {\n  int n = board.size();\n  for (int up = 1; up <= row; up++) {\n    int left = column - up, right = column + up;\n    if (board[row - up][column] == 'Q') return false;\n    if (left >= 0 && board[row - up][left] == 'Q') return false;\n    if (right < n && board[row - up][right] == 'Q') return false;\n  }\n  return true;\n}",
        check: "vector<vector<char>> test(4, vector<char>(4, '.')); test[0][1] = 'Q'; cout << isSafe(test, 1, 0) << isSafe(test, 1, 1) << isSafe(test, 1, 2) << isSafe(test, 1, 3) << isSafe(test, 2, 3) << isSafe(test, 2, 0) << isSafe(test, 3, 1) << isSafe(test, 0, 0);",
        outcome: "`up` walks away from the new queen, one row at a time. The two diagonals move one column further with each step.",
      },
      {
        story: "Now place a queen, and let the function solve the rest of the board. If that fails, take the queen back and try the next column. This is called backtracking.",
        task: "Write `solve(board, row)`. It returns `true` when all rows are filled.",
        starter: "bool solve(vector<vector<char>>& board, int row) {\n  int n = board.size();\n  if (row == n) return true;\n  for (int column = 0; column < n; column++) {\n    if (!isSafe(board, row, column)) continue;\n\n  }\n  return false;\n}",
        solution: "bool solve(vector<vector<char>>& board, int row) {\n  int n = board.size();\n  if (row == n) return true;\n  for (int column = 0; column < n; column++) {\n    if (!isSafe(board, row, column)) continue;\n    board[row][column] = 'Q';\n    if (solve(board, row + 1)) return true;\n    board[row][column] = '.';\n  }\n  return false;\n}",
        check: "vector<vector<char>> five(5, vector<char>(5, '.')), three(3, vector<char>(3, '.')); cout << solve(five, 0) << solve(three, 0); for (auto& line : five) for (char spot : line) cout << spot; for (auto& line : three) for (char spot : line) cout << spot;",
        outcome: "The line that sets the spot back to `'.'` is the important one. Without it, old mistakes would stay on the board.",
      },
      {
        story: "Watch the queens come and go. This takes a while, so you can turn up the speed.",
        task: "Solve the board, starting in row 0.",
        solution: "solve(board, 0);",
        check: "for (auto& line : board) for (char spot : line) cout << spot;",
        outcome: "The first queen had to leave the corner. No solution starts there.",
      },
    ],
    cost: {
      time: "O(n!)",
      space: "O(n²)",
      reason: "The first row has n choices, the next one fewer, and so on. Checking early cuts off most of them. The board itself is the memory.",
    },
    takeaways: [
      { code: "board[row][column] = 'Q';", meaning: "Try it." },
      { code: "if (solve(board, row + 1)) return true;", meaning: "Did that lead to a solution?" },
      { code: "board[row][column] = '.';", meaning: "If not, take it back." },
    ],
  },
];
