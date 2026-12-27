import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type TextInputInstance,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCodePreview } from "@/hooks/useCodePreview";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import { usePlayback } from "@/hooks/usePlayback";
import { useScrollToItem } from "@/hooks/useScrollToItem";
import type { Hints } from "@/scene/hints";
import { getMemory, type CodeEntry, type CodeSession } from "@/session/code-session";
import { useWindowSize } from "@/hooks/useWindowSize";
import { COLORS, SPACE } from "@/theme";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { CodeView } from "./CodeView";
import { KeyboardArea } from "./KeyboardArea";
import { PlaybackBar } from "./PlaybackBar";
import { Prompt } from "./Prompt";
import { RichText } from "./RichText";
import { Stage } from "./Stage";
import { SCROLL_STYLE } from "@/utils/scrollStyle";

export type TranscriptItem = {
  key: string;
  kind: string;
  content: ReactNode;
};

/** The item to bring into view, whenever this changes. */
export type TranscriptAnchor = { key: string; edge: "top" | "bottom"; revision?: number };

type CodeScreenProps = {
  session: CodeSession;
  hints?: Hints;
  items: TranscriptItem[];
  anchor: TranscriptAnchor;
  input: string;
  inputRef: RefObject<TextInputInstance | null>;
  isTyping?: boolean;
  /** Code that was in the field from the beginning. It needs no preview until somebody changes it. */
  starter?: string;
  onInputChange: (input: string) => void;
  onSubmit: (input: string) => void;
  /** A second picture, like the goal of a challenge. */
  aside?: ReactNode;
};

/** The beads above, the conversation below them, and the code field at the bottom. */
export function CodeScreen({
  session,
  hints,
  items,
  anchor,
  input,
  inputRef,
  isTyping = false,
  starter,
  onInputChange,
  onSubmit,
  aside,
}: CodeScreenProps) {
  const { width, height } = useWindowSize();
  const isWide = width > height && width >= 640;
  const isKeyboardVisible = useKeyboardVisible();
  const { scrollRef, rememberHeight, rememberItem, scrollToItem } = useScrollToItem();
  const { program, entries, moments, sources } = session;
  const memory = useMemo(() => getMemory(session), [session]);
  const playback = usePlayback(moments);
  const { moment, canPlay, speed, moveTo } = playback;
  const preview = useCodePreview(program, isTyping || input === starter ? "" : input);

  // Beads that move need the room that the keyboard takes.
  useEffect(() => {
    if (moments.length > 1 && Platform.OS !== "web") Keyboard.dismiss();
  }, [moments]);

  const isShowingCode = moment !== null;
  // Waits until the new item has its height.
  useEffect(() => {
    if (isShowingCode) return;
    const timer = setTimeout(() => {
      // The task is at the end of its item, and that matters most while typing.
      const position = anchor.edge === "top" && !isKeyboardVisible ? 0 : 1;
      scrollToItem(anchor.key, position, SPACE.medium);
    }, 80);
    return () => clearTimeout(timer);
  }, [anchor.key, anchor.edge, anchor.revision, isShowingCode, isKeyboardVisible, scrollToItem]);

  const announcedRef = useRef(entries);
  useEffect(() => {
    if (announcedRef.current === entries) return;
    announcedRef.current = entries;
    const entry = entries.at(-1);
    const text = entry?.error?.message ?? entry?.output;
    if (text) AccessibilityInfo.announceForAccessibility(text.replaceAll("`", ""));
  }, [entries]);

  return (
    <KeyboardArea>
      <SafeAreaView
        edges={isKeyboardVisible ? ["left", "right"] : ["left", "right", "bottom"]}
        style={[styles.screen, isWide && styles.screenWide]}
      >
        <View
          style={[
            styles.upper,
            isShowingCode && !isWide && styles.upperPlaying,
            isKeyboardVisible && !isWide && styles.upperTyping,
          ]}
        >
          {aside}
          <Stage memory={memory} moment={moment} moments={moments} hints={hints} speed={speed} />
          {canPlay && !isKeyboardVisible && <PlaybackBar playback={playback} count={moments.length} />}
        </View>
        <View style={[styles.half, styles.lower, isWide && styles.lowerWide]}>
          {moment ? (
            <>
              <CodeView code={sources.get(moment.source) ?? ""} currentLine={moment.line} />
              {moment.output !== "" && (
                <AppText variant="mono" numberOfLines={3} style={styles.output}>
                  {moment.output}
                </AppText>
              )}
              <View style={styles.skip}>
                <Button title="Skip to the end" onPress={() => moveTo(moments.length)} />
              </View>
            </>
          ) : (
            <>
              <ScrollView
                ref={scrollRef}
                onLayout={rememberHeight}
                style={[styles.list, SCROLL_STYLE]}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.listContent}
              >
                {items.map(({ key, content }) => (
                  <View key={key} onLayout={(event) => rememberItem(key, event)} style={styles.item}>
                    {content}
                  </View>
                ))}
              </ScrollView>
              {preview && (
                <AppText
                  variant="small"
                  numberOfLines={3}
                  style={[styles.preview, preview.kind === "problem" && styles.previewProblem]}
                >
                  {preview.kind === "change" && <AppText variant="strong" style={styles.condition}>If you press Run: </AppText>}
                  <RichText text={preview.text} />
                </AppText>
              )}
              <Prompt
                program={program}
                entries={entries}
                input={input}
                inputRef={inputRef}
                isTyping={isTyping}
                onInputChange={onInputChange}
                onSubmit={onSubmit}
              />
            </>
          )}
        </View>
      </SafeAreaView>
    </KeyboardArea>
  );
}

export function createEntryItems(entries: CodeEntry[]): TranscriptItem[] {
  return entries.map((entry) => ({
    key: `entry-${entry.id}`,
    kind: "entry",
    content: <Entry entry={entry} />,
  }));
}

function Entry({ entry: { code, output, error, isTrimmed } }: { entry: CodeEntry }) {
  const place = error && code.includes("\n") ? `Line ${error.line}: ` : "";
  return (
    <View style={styles.entry}>
      <AppText variant="mono" selectable>
        {code}
      </AppText>
      {output !== "" && (
        <AppText variant="mono" selectable style={styles.printed}>
          {output.trimEnd()}
        </AppText>
      )}
      {error && (
        <AppText variant="small" selectable style={styles.error}>
          {place}
          <RichText text={error.message} />
        </AppText>
      )}
      {isTrimmed && <AppText variant="small">This did so much that some of it isn’t shown.</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Goes on below the code field, down to the edge of the phone. */
  screen: { flex: 1, backgroundColor: COLORS.fieldDeep },
  screenWide: { flexDirection: "row", backgroundColor: COLORS.field },
  upper: { flex: 1, minHeight: 0, minWidth: 0 },
  /** The beads matter more than the code while they move. */
  upperPlaying: { flex: 1.35 },
  /** The task has to stay readable above the keyboard. */
  upperTyping: { flex: 0.62 },
  half: { flex: 1, minHeight: 0, minWidth: 0 },
  lower: { backgroundColor: COLORS.fieldDeep, borderTopWidth: 1, borderTopColor: COLORS.line },
  lowerWide: { borderTopWidth: 0, borderLeftWidth: 1, borderLeftColor: COLORS.line },
  list: { flex: 1 },
  listContent: { paddingTop: SPACE.medium, paddingBottom: SPACE.small },
  item: { paddingHorizontal: SPACE.large, paddingBottom: SPACE.medium },
  entry: { paddingLeft: SPACE.medium, borderLeftWidth: 3, borderLeftColor: COLORS.line },
  printed: { color: COLORS.relief },
  error: { color: COLORS.alarm },
  output: {
    paddingHorizontal: SPACE.large,
    paddingVertical: SPACE.small,
    color: COLORS.relief,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
  },
  skip: { flexDirection: "row", paddingHorizontal: SPACE.large, paddingVertical: SPACE.small },
  preview: {
    paddingHorizontal: SPACE.large,
    paddingVertical: SPACE.small,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
  },
  previewProblem: { color: COLORS.alarm },
  condition: { fontSize: 15, lineHeight: 21 },
});
