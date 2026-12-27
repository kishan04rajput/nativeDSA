import type { Lesson } from "@/content/types";
import { runCode } from "@/cpp/run-code";
import type { Program } from "@/cpp/values";
import { runCheck, startSession, submitCode, type CodeSession } from "./code-session";

export type LessonSession = {
  code: CodeSession;
  stepIndex: number;
  /** The program at the start of this step, to try it again. */
  stepStart: Program;
  /** Runs up to this one belong to earlier steps. */
  earlierCount: number;
  isStepComplete: boolean;
  isFinished: boolean;
};

export type LessonAction =
  | { type: "submit"; code: string }
  | { type: "continue" }
  | { type: "retry" }
  | { type: "restart" };

export function startLesson(lesson: Lesson): LessonSession {
  const code = startSession(lesson.setup);
  return { code, stepIndex: 0, stepStart: code.program, earlierCount: 0, isStepComplete: false, isFinished: false };
}

export function updateLesson(lesson: Lesson, session: LessonSession, action: LessonAction): LessonSession {
  switch (action.type) {
    case "restart":
      return startLesson(lesson);
    case "retry":
      return {
        ...session,
        code: { ...session.code, program: session.stepStart, moments: [] },
        isStepComplete: false,
      };
    case "continue":
      if (!session.isStepComplete || session.isFinished) return session;
      if (session.stepIndex === lesson.steps.length - 1) return { ...session, isFinished: true };
      return {
        ...session,
        code: { ...session.code, moments: [] },
        stepIndex: session.stepIndex + 1,
        stepStart: session.code.program,
        earlierCount: session.code.runCount,
        isStepComplete: false,
      };
    case "submit": {
      const code = submitCode(session.code, action.code);
      const hasError = code.entries.at(-1)?.error != null;
      const isStepComplete =
        session.isStepComplete || (!hasError && isSolved(lesson, session.stepIndex, code.program));
      return { ...session, code, isStepComplete };
    }
  }
}

function isSolved(lesson: Lesson, stepIndex: number, program: Program): boolean {
  const { check } = lesson.steps[stepIndex];
  return runCheck(program, check) === runCheck(getSolvedProgram(lesson, stepIndex), check);
}

const solvedPrograms = new WeakMap<Lesson, Program[]>();

/** The program after the solutions of every step up to this one. */
export function getSolvedProgram(lesson: Lesson, stepIndex: number): Program {
  const programs = solvedPrograms.get(lesson) ?? [];
  solvedPrograms.set(lesson, programs);
  for (let index = programs.length; index <= stepIndex; index += 1) {
    const before = programs[index - 1] ?? startSession(lesson.setup).program;
    programs.push(runCode(before, lesson.steps[index].solution).program);
  }
  return programs[stepIndex];
}
