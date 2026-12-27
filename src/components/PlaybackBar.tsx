import Slider from "@react-native-community/slider";
import { StyleSheet, View } from "react-native";
import { SPEEDS, type Playback } from "@/hooks/usePlayback";
import { COLORS, SPACE, TOUCH_SIZE } from "@/theme";
import { AppText } from "./AppText";
import { HeaderButton } from "./HeaderButton";

type PlaybackBarProps = { playback: Playback; count: number };

/** Plays the newest run, or goes through it by hand. */
export function PlaybackBar({ playback, count }: PlaybackBarProps) {
  const { position, isPlaying, isAtEnd, speed, setSpeed, moveTo, togglePlaying } = playback;
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
  const progress = isAtEnd ? `${count} of ${count}` : `${position} of ${count}`;
  return (
    <View style={styles.bar}>
      <HeaderButton title={isPlaying ? "Pause" : isAtEnd ? "Replay" : "Play"} onPress={togglePlaying} />
      <Slider
        accessibilityLabel="Moment"
        accessibilityValue={{ min: 0, max: count, now: position, text: progress }}
        aria-valuemin={0}
        aria-valuemax={count}
        aria-valuenow={position}
        aria-valuetext={progress}
        minimumValue={0}
        maximumValue={count}
        step={1}
        value={position}
        onValueChange={(value) => {
          if (Math.round(value) !== position) moveTo(Math.round(value));
        }}
        minimumTrackTintColor={COLORS.gold}
        maximumTrackTintColor={COLORS.line}
        thumbTintColor={COLORS.gold}
        style={styles.slider}
      />
      <AppText variant="mono" maxFontSizeMultiplier={1.2} accessible={false} style={styles.progress}>
        {`${position}/${count}`}
      </AppText>
      <HeaderButton title={`${speed}×`} label={`Speed ${speed}. Change to ${nextSpeed}`} onPress={() => setSpeed(nextSpeed)} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE.small,
    paddingHorizontal: SPACE.medium,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    backgroundColor: COLORS.field,
  },
  slider: { flex: 1, height: TOUCH_SIZE - 6 },
  progress: { fontSize: 13, color: COLORS.inkMuted },
});
