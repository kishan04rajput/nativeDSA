import { memo, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import type { SceneBead, Tone } from "@/scene/types";
import { COLORS, FONTS } from "@/theme";
import { AppText } from "./AppText";

type BeadProps = {
  bead: SceneBead;
  /** Where it comes from when it's new: the place of the bead it was copied from. */
  start: { x: number; y: number } | null;
  duration: number;
};

const TONE_COLORS: Record<Tone, string> = {
  gold: COLORS.gold,
  turquoise: COLORS.turquoise,
  coral: COLORS.coral,
  plain: COLORS.inkMuted,
};

/** Cut off beads keep half of their brightness. */
const DIM_OPACITY = 0.5;

export const Bead = memo(function Bead({ bead, start, duration }: BeadProps) {
  const { x, y, width, height, text, tone, isDim, isDone, isLooked, caption, description } = bead;
  const left = useSharedValue(start?.x ?? x);
  const top = useSharedValue(start?.y ?? y);
  const scale = useSharedValue(start || duration === 0 ? 1 : 0.4);
  const brightness = useSharedValue(isDim ? DIM_OPACITY : 1);

  const placeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: left.get() - width / 2 },
      { translateY: top.get() - height / 2 },
      { scale: scale.get() },
    ],
  }));
  const brightnessStyle = useAnimatedStyle(() => ({ opacity: brightness.get() }));

  useEffect(() => {
    left.set(withTiming(x, { duration }));
    top.set(withTiming(y, { duration }));
    scale.set(withTiming(1, { duration }));
  }, [x, y, duration, left, top, scale]);

  useEffect(() => {
    brightness.set(withTiming(isDim ? DIM_OPACITY : 1, { duration }));
  }, [isDim, duration, brightness]);

  const radius = height / 2;
  return (
    <Animated.View
      accessible
      accessibilityRole="text"
      accessibilityLabel={description}
      style={[styles.place, { width, height }, placeStyle]}
    >
      {/* Keeps the thread from shining through a bead that is half as bright. */}
      <View style={[styles.back, { borderRadius: radius }]} />
      <Animated.View
        style={[
          styles.glass,
          { borderRadius: radius, backgroundColor: TONE_COLORS[tone] },
          isLooked && styles.looked,
          brightnessStyle,
        ]}
      >
        <View style={[styles.shine, { borderRadius: radius, height: height * 0.3 }]} />
        <AppText
          numberOfLines={1}
          maxFontSizeMultiplier={1}
          style={[styles.text, { fontSize: height < 34 ? 13 : 16 }]}
        >
          {text}
        </AppText>
      </Animated.View>
      {isDone && <View style={[styles.done, { borderRadius: radius + 5 }]} />}
      {caption !== undefined && (
        <View style={[styles.caption, { top: height + 1 }]}>
          <AppText variant="small" maxFontSizeMultiplier={1} numberOfLines={1} style={styles.captionText}>
            {caption}
          </AppText>
        </View>
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  place: { position: "absolute", left: 0, top: 0 },
  back: { ...StyleSheet.absoluteFill, backgroundColor: COLORS.field },
  glass: { flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  shine: {
    position: "absolute",
    top: 3,
    left: "16%",
    right: "16%",
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
  looked: { borderWidth: 4, borderColor: COLORS.ink },
  done: {
    position: "absolute",
    top: -5,
    left: -5,
    right: -5,
    bottom: -5,
    borderWidth: 2,
    borderColor: COLORS.relief,
  },
  text: { fontFamily: FONTS.monoStrong, lineHeight: 22, color: COLORS.fieldDeep },
  caption: { position: "absolute", left: -14, right: -14, alignItems: "center" },
  captionText: { fontSize: 12, lineHeight: 16 },
});
