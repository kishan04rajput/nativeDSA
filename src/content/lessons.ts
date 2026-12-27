import { CPP_AND_STL_LESSONS } from "./lessons/cpp-and-stl";
import { DIVIDE_AND_CONQUER_LESSONS } from "./lessons/divide-and-conquer";
import { DYNAMIC_PROGRAMMING_LESSONS } from "./lessons/dynamic-programming";
import { GRAPHS_LESSONS } from "./lessons/graphs";
import { GREEDY_LESSONS } from "./lessons/greedy";
import { HASHING_LESSONS } from "./lessons/hashing";
import { HEAPS_LESSONS } from "./lessons/heaps";
import { LISTS_STACKS_QUEUES_LESSONS } from "./lessons/lists-stacks-queues";
import { PATHS_LESSONS } from "./lessons/paths";
import { RECURSION_LESSONS } from "./lessons/recursion";
import { SEARCHING_LESSONS } from "./lessons/searching";
import { SORTING_LESSONS } from "./lessons/sorting";
import { TREES_LESSONS } from "./lessons/trees";
import type { Lesson } from "./types";

/** Every lesson, in the order they are learned. */
export const LESSONS: Lesson[] = [
  ...CPP_AND_STL_LESSONS,
  ...SEARCHING_LESSONS,
  ...SORTING_LESSONS,
  ...RECURSION_LESSONS,
  ...LISTS_STACKS_QUEUES_LESSONS,
  ...HASHING_LESSONS,
  ...TREES_LESSONS,
  ...HEAPS_LESSONS,
  ...DIVIDE_AND_CONQUER_LESSONS,
  ...GREEDY_LESSONS,
  ...DYNAMIC_PROGRAMMING_LESSONS,
  ...GRAPHS_LESSONS,
  ...PATHS_LESSONS,
];

export const findLesson = (slug: string) => LESSONS.find((lesson) => lesson.slug === slug);
