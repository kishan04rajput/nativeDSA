import { Pressable, StyleSheet } from "react-native";
import { COLORS, SPACE, TOUCH_SIZE } from "@/theme";
import { AppText } from "./AppText";

type HeaderButtonProps = {
  title: string;
  /** For screen readers, when the title alone doesn't say enough. */
  label?: string;
  onPress: () => void;
};

export function HeaderButton({ title, label, onPress }: HeaderButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      onPress={onPress}
      style={styles.button}
    >
      <AppText variant="strong" maxFontSizeMultiplier={1.2} style={styles.text}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: TOUCH_SIZE, justifyContent: "center", paddingHorizontal: SPACE.small },
  text: { fontSize: 16, color: COLORS.gold },
});
