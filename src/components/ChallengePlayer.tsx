import { Link, Stack } from "expo-router";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { CHALLENGES } from "@/content/challenges";
import type { Challenge } from "@/content/types";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import { useTypist } from "@/hooks/useTypist";
import { saveResult } from "@/progress/solved-challenges";
import {
  describeTries,
  getGoal,
  startChallenge,
  updateChallenge,
  type ChallengeAction,
  type ChallengeSession,
} from "@/session/challenge-session";
import { COLORS, SPACE } from "@/theme";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { CodeScreen, createEntryItems, type TranscriptAnchor, type TranscriptItem } from "./CodeScreen";
import { HeaderButton } from "./HeaderButton";
import { HeaderTitle } from "./HeaderTitle";
import { RichText } from "./RichText";
import { Stage } from "./Stage";

export function ChallengePlayer({ challenge }: { challenge: Challenge }) {
  const [session, dispatch] = useReducer(
    (current: ChallengeSession, action: ChallengeAction) => updateChallenge(challenge, current, action),
    challenge,
    startChallenge,
  );
  const [isHintOpen, setIsHintOpen] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);
  const isKeyboardVisible = useKeyboardVisible();
  const submit = useCallback((code: string) => dispatch({ type: "submit", code }), []);
  const starter = challenge.starter ?? "";
  const { input, isTyping, changeInput, typeCode } = useTypist(submit, starter);
  const { code, solvedIn, isAnswerShown } = session;
  const { entries, runCount } = code;
  const goal = getGoal(challenge);

  const restart = () => {
    dispatch({ type: "restart" });
    changeInput(starter);
    setIsHintOpen(false);
  };

  const items = useMemo((): TranscriptItem[] => {
    const isSolved = solvedIn !== null;
    const lastEntry = entries.at(-1);
    const isWrong = !isSolved && lastEntry !== undefined && lastEntry.error === null;
    const nextChallenge = CHALLENGES[CHALLENGES.indexOf(challenge) + 1];
    const brief: TranscriptItem = {
      key: "brief",
      kind: "brief",
      content: (
        <View style={styles.block}>
          <AppText variant="strong" style={styles.brief}>
            <RichText text={challenge.brief} />
          </AppText>
          {isHintOpen && (
            <AppText>
              <RichText text={challenge.hint} />
            </AppText>
          )}
          {!isSolved && !isKeyboardVisible && (
            <View style={styles.buttons}>
              {!isHintOpen && <Button title="Give me a hint" onPress={() => setIsHintOpen(true)} />}
              <Button
                title="Show me the answer"
                kind="plain"
                disabled={isTyping}
                onPress={() => {
                  dispatch({ type: "show-answer" });
                  typeCode(starter, challenge.solution);
                }}
              />
            </View>
          )}
        </View>
      ),
    };
    const notYet: TranscriptItem = {
      key: "not-yet",
      kind: "not-yet",
      content: (
        <View style={styles.block}>
          <AppText>Not there yet. You can go on from here, or go back to the start.</AppText>
          <View style={styles.buttons}>
            <Button title="Back to the start" onPress={() => dispatch({ type: "undo" })} />
          </View>
        </View>
      ),
    };
    const result: TranscriptItem = {
      key: "result",
      kind: "result",
      content: (
        <View style={styles.block}>
          <AppText variant="title" accessibilityRole="header">
            {isAnswerShown ? "That is one way to do it" : `Solved on ${describeTries(solvedIn ?? 1)}`}
          </AppText>
          <View style={styles.buttons}>
            {nextChallenge && !isAnswerShown && (
              <Link replace asChild href={{ pathname: "/challenges/[challenge]", params: { challenge: nextChallenge.slug } }}>
                <Button title={`Next: ${nextChallenge.title}`} kind="primary" />
              </Link>
            )}
            <Button
              title={isAnswerShown ? "Now try it yourself" : "Solve it again"}
              onPress={() => {
                dispatch({ type: "restart" });
                changeInput(starter);
              }}
            />
          </View>
        </View>
      ),
    };
    return [
      brief,
      ...createEntryItems(entries),
      ...(isWrong ? [notYet] : []),
      ...(isSolved ? [result] : []),
    ];
  }, [entries, challenge, starter, isHintOpen, solvedIn, isAnswerShown, isTyping, isKeyboardVisible, typeCode, changeInput]);

  useEffect(() => {
    if (solvedIn !== null && !isAnswerShown) saveResult(challenge.slug, solvedIn);
  }, [solvedIn, isAnswerShown, challenge.slug]);

  const lastItem = items[items.length - 1];
  const anchor: TranscriptAnchor =
    lastItem.key === "brief"
      ? { key: "brief", edge: "top" }
      : { key: lastItem.key, edge: "bottom", revision: runCount };

  return (
    <>
      <Stack.Screen
        options={{
          title: challenge.title,
          headerTitle: () => <HeaderTitle title={challenge.title} />,
          headerRight: runCount > 0 ? () => <HeaderButton title="Start over" onPress={restart} /> : undefined,
        }}
      />
      <CodeScreen
        session={code}
        hints={challenge.hints}
        items={items}
        anchor={anchor}
        input={input}
        inputRef={inputRef}
        isTyping={isTyping}
        starter={challenge.starter}
        onInputChange={changeInput}
        onSubmit={(submittedCode) => {
          submit(submittedCode);
          changeInput(submittedCode.includes("\n") ? submittedCode : "");
        }}
        aside={
          <View style={styles.goal}>
            <AppText variant="strong" maxFontSizeMultiplier={1.2} style={styles.goalTitle}>
              Goal
            </AppText>
            <Stage memory={goal.memory} moment={null} hints={challenge.hints} />
          </View>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: SPACE.small },
  brief: { color: COLORS.gold },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.medium, marginTop: 4 },
  goal: { flex: 0.8, backgroundColor: COLORS.field, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  goalTitle: { paddingHorizontal: SPACE.large, paddingTop: SPACE.small, color: COLORS.relief },
});
