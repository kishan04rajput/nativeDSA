import { Link, type LinkProps } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { COLORS, SPACE } from "@/theme";
import { AppText } from "./AppText";

type RowLinkProps = {
  href: LinkProps["href"];
  title: string;
  summary: string;
  isDone: boolean;
  /** Said after the title when it's done. */
  doneText: string;
  isFirst: boolean;
  isLast: boolean;
};

/** One lesson or challenge, as a bead on the thread that connects the list. */
export function RowLink({ href, title, summary, isDone, doneText, isFirst, isLast }: RowLinkProps) {
  return (
    <Link asChild href={href}>
      <Pressable style={styles.row} accessibilityLabel={`${title}. ${summary}${isDone ? ` ${doneText}.` : ""}`}>
        <View style={styles.rail}>
          <View style={[styles.thread, isFirst && styles.threadHidden]} />
          <View style={[styles.bead, isDone && styles.beadDone]} />
          <View style={[styles.thread, styles.threadBelow, isLast && styles.threadHidden]} />
        </View>
        <View style={styles.texts}>
          <AppText variant="strong">{title}</AppText>
          <AppText variant="small">{summary}</AppText>
          {isDone && (
            <AppText variant="small" style={styles.done}>
              {doneText}
            </AppText>
          )}
        </View>
      </Pressable>
    </Link>
  );
}

const BEAD = 22;

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: SPACE.medium, paddingHorizontal: SPACE.large },
  rail: { width: BEAD, alignItems: "center" },
  thread: { width: 3, height: 14, backgroundColor: COLORS.line },
  threadBelow: { flex: 1, height: undefined },
  threadHidden: { backgroundColor: "transparent" },
  bead: {
    width: BEAD,
    height: BEAD,
    borderRadius: BEAD / 2,
    borderWidth: 3,
    borderColor: COLORS.inkMuted,
    backgroundColor: COLORS.field,
  },
  beadDone: { borderColor: COLORS.gold, backgroundColor: COLORS.gold },
  texts: { flex: 1, paddingVertical: 12 },
  done: { color: COLORS.relief },
});
