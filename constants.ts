import { AlgorithmType } from "./types";

export const DEFAULT_FRAME_COUNT = 4;
export const DEFAULT_TRACE_LENGTH = 20;
export const MAX_PAGE_ID = 10;

export const ALGORITHM_DESCRIPTIONS: Record<AlgorithmType, string> = {
  [AlgorithmType.FIFO]: "First-In, First-Out: Replace the oldest page in memory.",
  [AlgorithmType.LRU]: "Least Recently Used: Replace the page that hasn't been used for the longest time.",
  [AlgorithmType.LFU]: "Least Frequently Used: Replace the page with the fewest references.",
  [AlgorithmType.OPT]: "Optimal: Replace the page that will not be used for the longest period of time (requires future knowledge).",
  [AlgorithmType.CLOCK]: "Clock (Second Chance): Approximation of LRU. Replaces pages with a use bit of 0, giving recently used pages a 'second chance'."
};

export const SAMPLE_TRACES = {
  SEQUENTIAL: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  LOCALITY: [1, 2, 1, 3, 1, 2, 4, 1, 2, 5, 1, 2],
  THRASHING: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2], // Worst case for FIFO size 4
};