import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import { createProgram, runCode, viewProgram } from "@/cpp/run-code";
import { useReducedMotion } from "./useReducedMotion";

const DEMO_CODE = `vector<int> nums = {1, 3, 5, 7, 9, 11};
int search(vector<int>& nums, int target) {
  int left = 0, right = (int)nums.size() - 1;
  while (left <= right) {
    int mid = (left + right) / 2;
    if (nums[mid] == target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`;

const MOMENT_DURATION = 1300;

const demo = (() => {
  const { program } = runCode(createProgram(), DEMO_CODE);
  const { moments } = runCode(program, "search(nums, 11);");
  return { memory: viewProgram(program), moments, lines: DEMO_CODE.split("\n") };
})();

/** A binary search that plays again and again while the screen is visible. */
export function useDemo() {
  const [position, setPosition] = useState(0);
  const isFocused = useIsFocused();
  const isStill = useReducedMotion();
  const isPlaying = isFocused && !isStill;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(
      () => setPosition((current) => (current + 1) % (demo.moments.length + 1)),
      MOMENT_DURATION,
    );
    return () => clearInterval(timer);
  }, [isPlaying]);

  // The first position shows the thread before anything happens.
  const moment = position === 0 ? null : demo.moments[position - 1];
  return { memory: demo.memory, moment, line: moment ? demo.lines[moment.line - 1].trim() : "search(nums, 11);" };
}
