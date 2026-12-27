import { Link, Stack } from "expo-router";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { AccessibilityInfo, StyleSheet, View, type TextInputInstance } from "react-native";
import { LESSONS } from "@/content/lessons";
import type { Lesson } from "@/content/types";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import { useTypist } from "@/hooks/useTypist";
import { markLessonCompleted } from "@/progress/completed-lessons";
import { startLesson, updateLesson, type LessonAction, type LessonSession } from "@/session/lesson-session";
import { COLORS, SPACE } from "@/theme";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { CodeScreen, createEntryItems, type TranscriptAnchor, type TranscriptItem } from "./CodeScreen";
import { HeaderButton } from "./HeaderButton";
import { HeaderTitle } from "./HeaderTitle";
import { RichText } from "./RichText";

export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const [session, dispatch] = useReducer(
    (current: LessonSession, action: LessonAction) => updateLesson(lesson, current, action),
    lesson,
    startLesson,
  );
  const [attempt, setAttempt] = useState(0);
  const inputRef = useRef<TextInputInstance>(null);
  const isKeyboardVisible = useKeyboardVisible();
  const submit = useCallback((code: string) => dispatch({ type: "submit", code }), []);
  const { code, stepIndex, earlierCount, isStepComplete, isFinished } = session;
  const { entries, runCount } = code;
  const step = lesson.steps[stepIndex];
  const { input, isTyping, changeInput, typeCode, stopTyping } = useTypist(submit, step.starter ?? "");

  const restart = () => {
    dispatch({ type: "restart" });
    changeInput(lesson.steps[0].starter ?? "");
    setAttempt((current) => current + 1);
  };

  const items = useMemo((): TranscriptItem[] => {
    // Only this step, because a phone has no room for the earlier ones.
    const stepEntries = entries.filter(({ id }) => id > earlierCount);
    const retry = () => {
      dispatch({ type: "retry" });
      changeInput(step.starter ?? "");
      setAttempt((current) => current + 1);
    };
    const task: TranscriptItem = {
      key: `task-${stepIndex}`,
      kind: "task",
      content: (
        <View style={styles.block}>
          <AppText variant="small">{`Step ${stepIndex + 1} of ${lesson.steps.length}`}</AppText>
          <AppText>
            <RichText text={step.story} />
          </AppText>
          <AppText variant="strong" style={styles.task}>
            <RichText text={step.task} />
          </AppText>
          {/* Who types needs the little room above the keyboard for the task. */}
          {!isStepComplete && !isKeyboardVisible && (
            <View style={styles.buttons}>
              <Button
                title="Type it for me"
                disabled={isTyping}
                onPress={() => {
                  // What was tried before could be in the way of the answer.
                  if (stepEntries.length > 0) dispatch({ type: "retry" });
                  typeCode(step.starter ?? "", step.solution);
                }}
              />
            </View>
          )}
        </View>
      ),
    };
    const outcome: TranscriptItem = {
      key: `outcome-${stepIndex}`,
      kind: "outcome",
      content: (
        <View style={styles.block}>
          <AppText>
            <RichText text={step.outcome} />
          </AppText>
          {!isFinished && (
            <View style={styles.buttons}>
              <Button
                title="Continue"
                kind="primary"
                onPress={() => {
                  stopTyping();
                  dispatch({ type: "continue" });
                  changeInput(lesson.steps[stepIndex + 1]?.starter ?? "");
                }}
              />
            </View>
          )}
        </View>
      ),
    };
    const notYet: TranscriptItem = {
      key: `not-yet-${stepIndex}`,
      kind: "not-yet",
      content: (
        <View style={styles.block}>
          <AppText>That runs, but it isn’t what this step asks for.</AppText>
          <View style={styles.buttons}>
            <Button title="Undo and try again" onPress={retry} />
          </View>
        </View>
      ),
    };
    const lastStepEntry = stepEntries.at(-1);
    const isWrong = !isStepComplete && lastStepEntry !== undefined && lastStepEntry.error === null;
    return [
      task,
      ...createEntryItems(stepEntries),
      ...(isWrong ? [notYet] : []),
      ...(isStepComplete ? [outcome] : []),
      ...(isFinished
        ? [{ key: "summary", kind: "summary", content: <LessonSummary lesson={lesson} /> }]
        : []),
    ];
  }, [
    entries, earlierCount, stepIndex, lesson, step, isStepComplete, isFinished, isTyping, isKeyboardVisible,
    typeCode, stopTyping, changeInput,
  ]);

  const getAnchor = (): TranscriptAnchor => {
    if (isFinished) return { key: "summary", edge: "top" };
    if (isStepComplete) return { key: `outcome-${stepIndex}`, edge: "bottom", revision: runCount };
    const lastItem = items[items.length - 1];
    return lastItem.kind === "task"
      ? { key: lastItem.key, edge: "top", revision: attempt }
      : { key: lastItem.key, edge: "bottom", revision: runCount };
  };

  useEffect(() => {
    if (isStepComplete) AccessibilityInfo.announceForAccessibility(step.outcome.replaceAll("`", ""));
  }, [isStepComplete, step]);
  useEffect(() => {
    if (isFinished) markLessonCompleted(lesson.slug);
  }, [isFinished, lesson.slug]);

  return (
    <>
      <Stack.Screen
        options={{
          title: lesson.title,
          headerTitle: () => <HeaderTitle title={lesson.title} />,
          headerRight: runCount > 0 ? () => <HeaderButton title="Start over" onPress={restart} /> : undefined,
        }}
      />
      <CodeScreen
        session={code}
        hints={lesson.hints}
        items={items}
        anchor={getAnchor()}
        input={input}
        inputRef={inputRef}
        isTyping={isTyping}
        starter={step.starter}
        onInputChange={changeInput}
        onSubmit={(submittedCode) => {
          submit(submittedCode);
          // A mistake in a long function shouldn't have to be typed again.
          changeInput(submittedCode.includes("\n") ? submittedCode : "");
        }}
      />
    </>
  );
}

function LessonSummary({ lesson }: { lesson: Lesson }) {
  const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1];
  const { cost, takeaways } = lesson;
  return (
    <View style={styles.block}>
      <AppText variant="title" accessibilityRole="header">
        Finished
      </AppText>
      <View style={styles.costs}>
        <Cost name="Time" value={cost.time} />
        <Cost name="Extra memory" value={cost.space} />
      </View>
      <AppText>
        <RichText text={cost.reason} />
      </AppText>
      <View>
        {takeaways.map(({ code, meaning }) => (
          <View key={code} style={styles.takeaway}>
            <AppText variant="mono" style={styles.task}>
              {code}
            </AppText>
            <AppText>
              <RichText text={meaning} />
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.buttons}>
        {nextLesson ? (
          <Link replace asChild href={{ pathname: "/learn/[lesson]", params: { lesson: nextLesson.slug } }}>
            <Button title={`Next: ${nextLesson.title}`} kind="primary" />
          </Link>
        ) : (
          <Link dismissTo asChild href="/sandbox">
            <Button title="Play in the sandbox" kind="primary" />
          </Link>
        )}
      </View>
    </View>
  );
}

function Cost({ name, value }: { name: string; value: string }) {
  return (
    <View accessible style={styles.cost}>
      <AppText variant="small">{name}</AppText>
      <AppText variant="title">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: SPACE.small },
  task: { color: COLORS.gold },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.medium, marginTop: 4 },
  costs: { flexDirection: "row", gap: SPACE.medium },
  cost: {
    paddingHorizontal: SPACE.medium,
    paddingVertical: SPACE.small,
    borderRadius: 6,
    backgroundColor: COLORS.fieldRaised,
  },
  takeaway: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.line },
});
