import { Pressable, StyleSheet, type PressableProps } from "react-native";
import { COLORS, RADIUS, TOUCH_SIZE } from "@/theme";
import { AppText } from "./AppText";

type ButtonProps = Omit<PressableProps, "style" | "children"> & {
  title: string;
  kind?: "primary" | "outlined" | "plain";
};

export function Button({ title, kind = "outlined", disabled, ...props }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      {...props}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <AppText variant="strong" style={kind === "primary" && styles.primaryText}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH_SIZE,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS,
    borderWidth: 1,
  },
  primary: { borderColor: COLORS.gold, backgroundColor: COLORS.gold },
  outlined: { borderColor: COLORS.line },
  plain: { borderColor: "transparent" },
  primaryText: { color: COLORS.fieldDeep },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.55 },
});
