import { StyleSheet, Text, type TextProps } from "react-native";
import { COLORS, FONTS } from "@/theme";

type AppTextProps = TextProps & {
  variant?: "body" | "strong" | "small" | "mono" | "title" | "headline";
};

/** Text in the app's own fonts and colours. */
export function AppText({ variant = "body", style, ...props }: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={variant === "headline" || variant === "title" ? 1.3 : 2}
      {...props}
      style={[styles[variant], style]}
    />
  );
}

const display = {
  fontFamily: FONTS.textStrong,
  color: COLORS.ink,
};

const styles = StyleSheet.create({
  body: { fontFamily: FONTS.text, fontSize: 17, lineHeight: 25, color: COLORS.ink },
  strong: { fontFamily: FONTS.textStrong, fontSize: 17, lineHeight: 25, color: COLORS.ink },
  small: { fontFamily: FONTS.text, fontSize: 15, lineHeight: 21, color: COLORS.inkMuted },
  mono: { fontFamily: FONTS.mono, fontSize: 15, lineHeight: 22, color: COLORS.ink },
  title: { ...display, fontSize: 21, lineHeight: 26, letterSpacing: -0.4 },
  headline: { ...display, fontSize: 38, lineHeight: 42, letterSpacing: -0.9 },
});
