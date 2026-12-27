import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useWindowSize } from "@/hooks/useWindowSize";
import { COLORS, SPACE } from "@/theme";
import { AppText } from "./AppText";
import { HeaderButton } from "./HeaderButton";

type BottomSheetProps = {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  /** Set for long lists, which scroll inside the sheet. */
  isTall?: boolean;
  children: ReactNode;
};

/** Above tabs, the safe area also counts the tab bar, which the sheet covers anyway. */
const HOME_INDICATOR_SIZE = 34;

export function BottomSheet({ title, isOpen, onClose, isTall, children }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowSize();
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        onPress={onClose}
        style={styles.outside}
      />
      <View
        accessibilityViewIsModal
        style={[
          styles.sheet,
          { maxHeight: height * 0.9, paddingBottom: Math.min(insets.bottom, HOME_INDICATOR_SIZE) },
          isTall && { height: height * 0.8 },
        ]}
      >
        <View style={styles.heading}>
          <AppText variant="title" accessibilityRole="header" style={styles.title}>
            {title}
          </AppText>
          <HeaderButton title="Close" onPress={onClose} />
        </View>
        {children}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  outside: { flex: 1 },
  sheet: {
    backgroundColor: COLORS.fieldRaised,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    borderColor: COLORS.line,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: SPACE.large,
    paddingRight: SPACE.medium,
    paddingVertical: SPACE.small,
  },
  title: { flex: 1 },
});
