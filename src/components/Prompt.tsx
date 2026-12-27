import { useEffect, useRef, useState, type RefObject } from "react";
import {
  Platform,
  StyleSheet,
  View,
  type TextInputInstance,
  type TextInputKeyPressEvent,
} from "react-native";
import type { Program } from "@/cpp/values";
import { useCaret } from "@/hooks/useCaret";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import type { CodeEntry } from "@/session/code-session";
import { useWindowSize } from "@/hooks/useWindowSize";
import { COLORS, SPACE, TOUCH_SIZE } from "@/theme";
import { indentTyped, isRunRequest } from "@/utils/codeTyping";
import { moveCaret } from "@/utils/moveCaret";
import { Button } from "./Button";
import { CommandField } from "./CommandField";
import { HelpKeys, type HelpKey } from "./HelpKeys";

type PromptProps = {
  program: Program;
  entries: CodeEntry[];
  input: string;
  inputRef: RefObject<TextInputInstance | null>;
  /** The app is typing, so the field follows the end of the text. */
  isTyping: boolean;
  onInputChange: (input: string) => void;
  onSubmit: (input: string) => void;
};

const LINE_HEIGHT = 22;
/** Leaves room for the task while nobody is typing. */
const MOST_LINES = 5;
const MOST_LINES_FOCUSED = 7;
/** Every character of the code font is this wide. */
const CHARACTER_WIDTH = 10;

export function Prompt({ program, entries, input, inputRef, isTyping, onInputChange, onSubmit }: PromptProps) {
  const [isFocused, setIsFocused] = useState(false);
  const isKeyboardVisible = useKeyboardVisible();
  /** How many runs back the arrow keys have gone. 0 is the code being typed. */
  const [recalled, setRecalled] = useState({ offset: 0, entries });
  /** The unfinished code, kept while the arrow keys show older code. */
  const draftRef = useRef("");
  const { getCaret, replaceText, caretProps } = useCaret(input, onInputChange, inputRef);
  // Any new run begins at the end of the list again.
  const historyOffset = recalled.entries === entries ? recalled.offset : 0;
  const lines = input.split("\n");
  const { fontScale } = useWindowSize();
  const [fieldWidth, setFieldWidth] = useState(0);
  const lineLength = Math.max(8, Math.floor(fieldWidth / (CHARACTER_WIDTH * Math.min(fontScale, 1.5))) - 1);
  /** Long lines wrap, and the field grows with them. */
  const shownLineCount = lines.reduce((count, line) => count + Math.max(1, Math.ceil(line.length / lineLength)), 0);

  const submit = () => {
    if (input.trim() === "") return;
    setRecalled({ offset: 0, entries });
    onSubmit(input);
  };

  const recall = (nextOffset: number) => {
    if (nextOffset < 0 || nextOffset > entries.length) return;
    if (historyOffset === 0) draftRef.current = input;
    setRecalled({ offset: nextOffset, entries });
    const code = nextOffset === 0 ? draftRef.current : entries[entries.length - nextOffset].code;
    replaceText(code, code.length);
  };

  const insert = (text: string, caretFromEnd = 0) => {
    const caret = getCaret() ?? input.length;
    const before = input.slice(0, caret) + text;
    replaceText(before + input.slice(caret), before.length - caretFromEnd);
  };

  const changeText = (typedText: string) => {
    if (isRunRequest(input, typedText)) {
      submit();
      return;
    }
    const indented = indentTyped(input, typedText);
    if (indented) replaceText(indented.text, indented.caret);
    else caretProps.onChangeText(typedText);
  };

  /** Shortcuts for a real keyboard. */
  const handleKey = (event: TextInputKeyPressEvent) => {
    if (Platform.OS !== "web") return;
    const { key, ctrlKey, metaKey } = event.nativeEvent as unknown as KeyboardEvent;
    if (key === "Enter" && (ctrlKey || metaKey)) {
      event.preventDefault();
      submit();
    } else if (lines.length === 1 && (key === "ArrowUp" || key === "ArrowDown")) {
      event.preventDefault();
      recall(historyOffset + (key === "ArrowUp" ? 1 : -1));
    }
  };

  // Phones scroll to the end of code that the app put there. It should be read from its first line.
  useEffect(() => {
    if (Platform.OS === "web" || isTyping || isFocused || input === "") return;
    const frame = requestAnimationFrame(() => moveCaret(inputRef.current, 0));
    return () => cancelAnimationFrame(frame);
  }, [isTyping, isFocused, input, inputRef]);

  const names = [...program.globals.keys(), ...program.functions.keys()];
  const keys: HelpKey[] = [
    { title: ";", label: "Semicolon", onPress: () => insert(";") },
    { title: "( )", label: "Round brackets", onPress: () => insert("()", 1) },
    { title: "[ ]", label: "Square brackets", onPress: () => insert("[]", 1) },
    { title: "{ }", label: "Curly brackets", onPress: () => insert("{}", 1) },
    { title: "=", label: "Equals", onPress: () => insert(" = ") },
    { title: "<", label: "Less than", onPress: () => insert("<") },
    { title: ">", label: "Greater than", onPress: () => insert(">") },
    { title: "+", label: "Plus", onPress: () => insert("+") },
    { title: "-", label: "Minus", onPress: () => insert("-") },
    { title: "->", label: "Arrow", onPress: () => insert("->") },
    { title: "&", label: "And sign", onPress: () => insert("&") },
    { title: "!", label: "Not", onPress: () => insert("!") },
    { title: "*", label: "Star", onPress: () => insert("*") },
    ...names.map((name) => ({ title: name, onPress: () => insert(name) })),
    {
      title: "↑",
      label: "Older code",
      isDisabled: historyOffset === entries.length,
      onPress: () => recall(historyOffset + 1),
    },
    {
      title: "↓",
      label: "Newer code",
      isDisabled: historyOffset === 0,
      onPress: () => recall(historyOffset - 1),
    },
  ];

  return (
    <View style={[styles.prompt, isFocused && styles.promptFocused]}>
      <View style={styles.line}>
        <CommandField
          fieldRef={inputRef}
          value={input}
          onChangeText={changeText}
          onSelectionChange={caretProps.onSelectionChange}
          onKeyPress={handleKey}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          multiline
          accessibilityLabel="Type C++ code"
          placeholder="Type C++ code"
          style={[styles.field, { height: Math.min(shownLineCount, isFocused ? MOST_LINES_FOCUSED : MOST_LINES) * LINE_HEIGHT * Math.min(fontScale, 1.5) + 22 }]}
          onLayout={({ nativeEvent }) => setFieldWidth(nativeEvent.layout.width)}
        />
        <Button title="Run" kind="primary" disabled={input.trim() === ""} onPress={submit} />
      </View>
      {isFocused && isKeyboardVisible && Platform.OS !== "web" && <HelpKeys keys={keys} />}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Leaves room on web so the fixed bottom-right Netlify badge does not cover the Run button. */
  prompt: {
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    backgroundColor: COLORS.fieldDeep,
    paddingBottom: Platform.OS === "web" ? 64 : 0,
  },
  promptFocused: { borderTopColor: COLORS.gold },
  line: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: SPACE.small,
    paddingLeft: SPACE.large,
    paddingRight: SPACE.medium,
    paddingVertical: 6,
  },
  field: {
    flex: 1,
    minHeight: TOUCH_SIZE,
    paddingVertical: 11,
    paddingHorizontal: 0,
    lineHeight: LINE_HEIGHT,
    textAlignVertical: "top",
  },
});
