import { checkNames } from "./check-names";
import { CodeError } from "./code-error";
import { Interpreter, type Moment } from "./interpreter";
import { viewMemory, type MemoryView } from "./memory-view";
import { parseCode } from "./parser";
import { copyMemory, Program } from "./values";

export type RunResult = {
  /** The number of this piece of code in `program.sources`. */
  source: number;
  /** The program after the code, or the one from before when something went wrong. */
  program: Program;
  /** Every visible change, in order. Also there when the code stopped halfway. */
  moments: Moment[];
  output: string;
  error: { message: string; line: number; isUnfinished: boolean } | null;
  /** There were more moments than anybody wants to watch, so some are missing. */
  isTrimmed: boolean;
};

export const createProgram = (): Program => new Program();

/** Runs C++ code in a program that may have run other code before. */
export function runCode(program: Program, code: string): RunResult {
  const nextProgram = copyMemory(program);
  const source = program.sources.size + 1;
  nextProgram.sources.set(source, code);
  let interpreter: Interpreter | null = null;
  try {
    const { statements, aliases } = parseCode(code, source, {
      structs: program.structs.keys(),
      aliases: program.aliases,
    });
    nextProgram.aliases = aliases;
    const mainFunction = statements.find(
      (statement) => statement.kind === "function" && statement.definition.name === "main",
    );
    checkNames(statements, program);
    interpreter = new Interpreter(nextProgram, mainFunction !== undefined, source);
    interpreter.executeAll(statements);
    const lastLine = statements.at(-1)?.line ?? 1;
    if (mainFunction?.kind === "function") {
      interpreter.callFunction(mainFunction.definition, [], mainFunction.line);
      nextProgram.functions.delete("main");
    }
    interpreter.finish(lastLine);
    const { moments, output, isTrimmed } = interpreter;
    return { source, program: nextProgram, moments, output, error: null, isTrimmed };
  } catch (error) {
    const problem = describeProblem(error);
    return {
      source,
      program,
      moments: interpreter?.moments ?? [],
      output: interpreter?.output ?? "",
      error: problem,
      isTrimmed: interpreter?.isTrimmed ?? false,
    };
  }
}

function describeProblem(error: unknown): NonNullable<RunResult["error"]> {
  if (error instanceof CodeError) {
    const { message, line, isUnfinished } = error;
    return { message, line, isUnfinished };
  }
  if (error instanceof RangeError) {
    return { message: "Too many calls are open. Does this recursion ever stop?", line: 1, isUnfinished: false };
  }
  throw error;
}

/** What is in memory while no code runs. */
export function viewProgram(program: Program): MemoryView {
  return viewMemory(program, [{ name: "main", source: 0, scopes: [program.globals], self: null, left: [], indexNames: program.indexNames }]);
}
