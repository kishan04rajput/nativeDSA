import { StyleSheet } from "react-native";
import { useWindowSize } from "@/hooks/useWindowSize";
import { AppText } from "./AppText";

/** The back button and "Start over" need this much of the header. */
const OTHER_CONTENT = 178;

/** A long title gets shorter instead of running into the button next to it. */
export function HeaderTitle({ title }: { title: string }) {
  const { width } = useWindowSize();
  return (
    <AppText
      variant="strong"
      accessibilityRole="header"
      numberOfLines={1}
      maxFontSizeMultiplier={1.2}
      style={[styles.title, { maxWidth: width - OTHER_CONTENT }]}
    >
      {title}
    </AppText>
  );
}

const styles = StyleSheet.create({ title: { fontSize: 18 } });
