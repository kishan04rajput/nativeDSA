import type { Moment } from "@/cpp/interpreter";
import type { MemoryView } from "@/cpp/memory-view";
import { createProgram, runCode, viewProgram, type RunResult } from "@/cpp/run-code";
import type { Program } from "@/cpp/values";

export type CodeEntry = {
  id: number;
  code: string;
  output: string;
  error: RunResult["error"];
  isTrimmed: boolean;
};

export type CodeSession = {
  program: Program;
  entries: CodeEntry[];
  /** Counts every run, so entry ids stay unique. */
  runCount: number;
  /** What the newest run did, to play it back. */
  moments: Moment[];
  /** Every piece of code that a moment can belong to. */
  sources: ReadonlyMap<number, string>;
};

/** Starts with code that already ran, without showing it. */
export function startSession(setup: string): CodeSession {
  const { program, error } = runCode(createProgram(), setup);
  if (error) throw new Error(`[code-session] The setup fails on line ${error.line}: ${error.message}`);
  return { program, entries: [], runCount: 0, moments: [], sources: program.sources };
}

export function submitCode(session: CodeSession, code: string): CodeSession {
  const { program, moments, output, error, isTrimmed, source } = runCode(session.program, code);
  const runCount = session.runCount + 1;
  return {
    program,
    runCount,
    moments,
    sources: new Map(session.program.sources).set(source, code),
    entries: [...session.entries, { id: runCount, code, output, error, isTrimmed }],
  };
}

export const getMemory = ({ program }: CodeSession): MemoryView => viewProgram(program);

/** Runs a check on a copy and returns what it prints. Null when the code doesn't work. */
export function runCheck(program: Program, check: string): string | null {
  const { output, error } = runCode(program, check);
  return error ? null : output;
}
