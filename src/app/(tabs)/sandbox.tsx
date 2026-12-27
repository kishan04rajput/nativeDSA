import { FlashList } from "@shopify/flash-list";
import { useCallback, useMemo, useReducer, useRef, useState } from "react";
import { Keyboard, Pressable, StyleSheet, View, type TextInputInstance } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/AppText";
import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { CodeScreen, createEntryItems, type TranscriptItem } from "@/components/CodeScreen";
import { HeaderButton } from "@/components/HeaderButton";
import { PageHead } from "@/components/PageHead";
import { CODE_REFERENCE, SANDBOX_SCENARIOS, type SandboxScenario } from "@/content/sandbox-scenarios";
import { useTypist } from "@/hooks/useTypist";
import { startSession, submitCode, type CodeSession } from "@/session/code-session";
import { COLORS, SPACE } from "@/theme";
import { createMetadata } from "@/utils/pageMetadata";
import { SCROLL_STYLE } from "@/utils/scrollStyle";

type SandboxAction =
  | { type: "submit"; code: string }
  | { type: "undo" }
  | { type: "load"; scenario: SandboxScenario };

/** The sandbox after every run. The last one is on screen. */
type SandboxHistory = CodeSession[];

const REFERENCE_ROWS = CODE_REFERENCE.flatMap(({ heading, examples }) => [
  { key: heading, heading },
  ...examples.map(([code, meaning]) => ({ key: code, code, meaning })),
]);

const startScenario = ({ code }: SandboxScenario): SandboxHistory => [startSession(code)];

function updateSandbox(history: SandboxHistory, action: SandboxAction): SandboxHistory {
  switch (action.type) {
    case "submit":
      return [...history, submitCode(history[history.length - 1], action.code)];
    case "undo":
      return history.length > 1 ? [...history.slice(0, -2), { ...history[history.length - 2], moments: [] }] : history;
    case "load":
      return startScenario(action.scenario);
  }
}

const PAGE = {
  title: "C++ sandbox",
  description: "Write any C++ you like and watch what happens in memory.",
};

export const generateMetadata = () => createMetadata(PAGE);

export default function SandboxScreen() {
  const [scenario, setScenario] = useState(SANDBOX_SCENARIOS[0]);
  const [history, dispatch] = useReducer(updateSandbox, scenario, startScenario);
  const [openSheet, setOpenSheet] = useState<"scenarios" | "code" | null>(null);
  const inputRef = useRef<TextInputInstance>(null);
  const submit = useCallback((code: string) => dispatch({ type: "submit", code }), []);
  const { input, changeInput } = useTypist(submit);
  const session = history[history.length - 1];
  const { entries } = session;

  const openSheetAlone = (sheet: "scenarios" | "code") => {
    Keyboard.dismiss();
    setOpenSheet(sheet);
  };

  const items = useMemo((): TranscriptItem[] => {
    if (entries.length > 0) return createEntryItems(entries);
    const greeting = "No tasks here. Type any C++ you like, or pick something from the examples.";
    return [
      { key: "greeting", kind: "greeting", content: <AppText style={styles.muted}>{greeting}</AppText> },
    ];
  }, [entries]);

  return (
    <SafeAreaView edges={["top"]} style={styles.screen}>
      <PageHead {...PAGE} />
      <View style={styles.header}>
        <AppText variant="title" accessibilityRole="header" numberOfLines={1} style={styles.title}>
          Sandbox
        </AppText>
        {history.length > 1 && <HeaderButton title="Undo" onPress={() => dispatch({ type: "undo" })} />}
        <HeaderButton title="Start from" onPress={() => openSheetAlone("scenarios")} />
        <HeaderButton title="Examples" onPress={() => openSheetAlone("code")} />
      </View>
      <CodeScreen
        session={session}
        hints={scenario.hints}
        items={items}
        anchor={{ key: items[items.length - 1].key, edge: "top", revision: history.length }}
        input={input}
        inputRef={inputRef}
        onInputChange={changeInput}
        onSubmit={(code) => {
          submit(code);
          changeInput("");
        }}
      />

      <BottomSheet title="Start from" isOpen={openSheet === "scenarios"} onClose={() => setOpenSheet(null)}>
        <View style={styles.scenarios}>
          {SANDBOX_SCENARIOS.map((option) => (
            <Button
              key={option.name}
              title={option.name}
              kind={option === scenario ? "primary" : "outlined"}
              accessibilityState={{ selected: option === scenario }}
              onPress={() => {
                dispatch({ type: "load", scenario: option });
                setScenario(option);
                changeInput("");
                setOpenSheet(null);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      <BottomSheet title="Examples" isTall isOpen={openSheet === "code"} onClose={() => setOpenSheet(null)}>
        <FlashList
          style={SCROLL_STYLE}
          data={REFERENCE_ROWS}
          keyExtractor={({ key }) => key}
          getItemType={(row) => ("heading" in row ? "heading" : "example")}
          contentContainerStyle={styles.examples}
          renderItem={({ item }) =>
            "heading" in item ? (
              <AppText variant="strong" accessibilityRole="header" style={styles.heading}>
                {item.heading}
              </AppText>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  changeInput(item.code);
                  setOpenSheet(null);
                }}
                style={({ pressed }) => [styles.example, pressed && styles.examplePressed]}
              >
                <AppText variant="mono" style={styles.exampleCode}>
                  {item.code}
                </AppText>
                <AppText variant="small">{item.meaning}</AppText>
              </Pressable>
            )
          }
        />
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.field },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: SPACE.large,
    paddingRight: SPACE.medium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  title: { flex: 1 },
  muted: { color: COLORS.inkMuted },
  scenarios: { padding: SPACE.large, gap: SPACE.medium },
  examples: { paddingHorizontal: SPACE.large, paddingBottom: SPACE.large },
  heading: { paddingTop: SPACE.large, paddingBottom: 4 },
  example: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.line },
  examplePressed: { opacity: 0.6 },
  exampleCode: { color: COLORS.gold },
});
