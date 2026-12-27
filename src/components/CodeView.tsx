import { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useScrollToItem } from "@/hooks/useScrollToItem";
import { COLORS, SPACE } from "@/theme";
import { AppText } from "./AppText";
import { SCROLL_STYLE } from "@/utils/scrollStyle";

type CodeViewProps = {
  code: string;
  /** The line that is running, counted from 1. */
  currentLine: number;
};

/** Follows the running line while the beads move. */
export function CodeView({ code, currentLine }: CodeViewProps) {
  const { scrollRef, rememberHeight, rememberItem, scrollToItem } = useScrollToItem();
  const lines = code.split("\n");

  useEffect(() => {
    // The lines get their places right after the first drawing.
    const frame = requestAnimationFrame(() => scrollToItem(String(currentLine), 0.4));
    return () => cancelAnimationFrame(frame);
  }, [currentLine, code, scrollToItem]);

  return (
    <ScrollView
      ref={scrollRef}
      onLayout={rememberHeight}
      style={[styles.view, SCROLL_STYLE]}
      contentContainerStyle={styles.content}
    >
      {lines.map((line, index) => {
        const number = index + 1;
        const isCurrent = number === currentLine;
        return (
          <View
            key={number}
            onLayout={(event) => rememberItem(String(number), event)}
            accessibilityState={{ selected: isCurrent }}
            style={[styles.line, isCurrent && styles.lineCurrent]}
          >
            <AppText variant="mono" maxFontSizeMultiplier={1.3} style={[styles.number, isCurrent && styles.numberCurrent]}>
              {number}
            </AppText>
            <AppText variant="mono" maxFontSizeMultiplier={1.3} style={[styles.text, isCurrent && styles.textCurrent]}>
              {line}
            </AppText>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  view: { flex: 1 },
  content: { paddingVertical: SPACE.small },
  line: { flexDirection: "row", paddingRight: SPACE.large, borderLeftWidth: 4, borderLeftColor: "transparent" },
  lineCurrent: { backgroundColor: COLORS.fieldRaised, borderLeftColor: COLORS.gold },
  number: { width: 40, paddingRight: SPACE.medium, textAlign: "right", color: COLORS.line },
  numberCurrent: { color: COLORS.gold },
  text: { flex: 1, fontSize: 14, color: COLORS.inkMuted },
  textCurrent: { color: COLORS.ink },
});
