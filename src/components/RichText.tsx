import { StyleSheet, Text } from "react-native";
import { COLORS, FONTS } from "@/theme";

/** Shows `inline code` that is written with backticks. Goes inside a Text. */
export function RichText({ text }: { text: string }) {
  return text.split("`").map((part, position) =>
    position % 2 === 1 ? (
      <Text key={position} style={styles.code}>
        {part}
      </Text>
    ) : (
      part
    ),
  );
}

const styles = StyleSheet.create({
  code: { fontFamily: FONTS.mono, backgroundColor: COLORS.fieldRaised },
});
