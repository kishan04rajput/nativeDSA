import type { Ref } from "react";
import { StyleSheet, TextInput, type TextInputInstance, type TextInputProps } from "react-native";
import { COLORS, FONTS } from "@/theme";

type CommandFieldProps = TextInputProps & { fieldRef: Ref<TextInputInstance> };

/** A text field that leaves commands the way they were typed. */
export function CommandField({ fieldRef, style, ...props }: CommandFieldProps) {
  return (
    <TextInput
      ref={fieldRef}
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect={false}
      spellCheck={false}
      keyboardAppearance="dark"
      maxFontSizeMultiplier={1.5}
      placeholderTextColor={COLORS.inkMuted}
      selectionColor={COLORS.gold}
      cursorColor={COLORS.gold}
      {...props}
      style={[styles.field, style]}
    />
  );
}

const styles = StyleSheet.create({
  field: { fontFamily: FONTS.mono, fontSize: 16, color: COLORS.ink },
});
