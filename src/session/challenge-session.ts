import type { Challenge } from "@/content/types";
import type { MemoryView } from "@/cpp/memory-view";
import { runCode, viewProgram } from "@/cpp/run-code";
import { runCheck, startSession, submitCode, type CodeSession } from "./code-session";

export type ChallengeSession = {
  code: CodeSession;
  /** Runs without a mistake, because a typing error shouldn't count. */
  tryCount: number;
  /** How many tries it took, once the goal is reached. */
  solvedIn: number | null;
  /** True when the app types the answer, which doesn't count as solving it. */
  isAnswerShown: boolean;
};

export type ChallengeAction =
  | { type: "submit"; code: string }
  | { type: "undo" }
  | { type: "restart" }
  | { type: "show-answer" };

export function startChallenge(challenge: Challenge): ChallengeSession {
  return { code: startSession(challenge.setup), tryCount: 0, solvedIn: null, isAnswerShown: false };
}

export function updateChallenge(
  challenge: Challenge,
  session: ChallengeSession,
  action: ChallengeAction,
): ChallengeSession {
  switch (action.type) {
    case "restart":
      return startChallenge(challenge);
    case "show-answer":
      return { ...startChallenge(challenge), isAnswerShown: true };
    case "undo":
      // The tries stay counted. Only the memory goes back.
      return { ...session, code: { ...session.code, program: startSession(challenge.setup).program, moments: [] } };
    case "submit": {
      const code = submitCode(session.code, action.code);
      if (code.entries.at(-1)?.error) return { ...session, code };
      const tryCount = session.tryCount + 1;
      const isSolved = runCheck(code.program, challenge.check) === getGoal(challenge).output;
      return { ...session, code, tryCount, solvedIn: session.solvedIn ?? (isSolved ? tryCount : null) };
    }
  }
}

type Goal = { memory: MemoryView; output: string | null };
const goals = new WeakMap<Challenge, Goal>();

/** The goal comes from the answer itself, so the two can't drift apart. */
export function getGoal(challenge: Challenge): Goal {
  const known = goals.get(challenge);
  if (known) return known;
  const { program } = runCode(startSession(challenge.setup).program, challenge.solution);
  const goal = { memory: viewProgram(program), output: runCheck(program, challenge.check) };
  goals.set(challenge, goal);
  return goal;
}

export const describeTries = (count: number) => (count === 1 ? "the first try" : `${count} tries`);
