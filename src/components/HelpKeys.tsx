import { FlashList } from "@shopify/flash-list";
import { Pressable, StyleSheet, View } from "react-native";
import { COLORS, RADIUS, SPACE, TOUCH_SIZE } from "@/theme";
import { AppText } from "./AppText";

export type HelpKey = {
  title: string;
  /** For people who can't see the symbol. */
  label?: string;
  isDisabled?: boolean;
  onPress: () => void;
};

/** What a phone keyboard hides behind other keys, or doesn't have at all. */
export function HelpKeys({ keys }: { keys: HelpKey[] }) {
  return (
    <View style={styles.row}>
      <FlashList
        horizontal
        data={keys}
        keyExtractor={({ title }, index) => `${title}-${index}`}
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        renderItem={({ item: { title, label, isDisabled, onPress } }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label ?? title}
            disabled={isDisabled}
            onPress={onPress}
            style={({ pressed }) => [
              styles.key,
              pressed && styles.keyPressed,
              isDisabled && styles.keyDisabled,
            ]}
          >
            <AppText variant="mono" maxFontSizeMultiplier={1.3} numberOfLines={1}>
              {title}
            </AppText>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: TOUCH_SIZE + 6, backgroundColor: COLORS.fieldDeep },
  content: { paddingHorizontal: SPACE.medium },
  key: {
    height: TOUCH_SIZE - 4,
    minWidth: TOUCH_SIZE,
    marginRight: SPACE.small,
    paddingHorizontal: SPACE.medium,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RADIUS,
    backgroundColor: COLORS.fieldRaised,
  },
  keyPressed: { backgroundColor: COLORS.line },
  keyDisabled: { opacity: 0.4 },
});
