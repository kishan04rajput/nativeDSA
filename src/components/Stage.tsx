import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import type { Moment } from "@/cpp/interpreter";
import type { MemoryView } from "@/cpp/memory-view";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { createScene } from "@/scene/create-scene";
import type { Hints } from "@/scene/hints";
import type { Scene, SceneLabel, SceneMarker } from "@/scene/types";
import { COLORS, FONTS, SPACE } from "@/theme";
import { SCROLL_STYLE } from "@/utils/scrollStyle";
import { AppText } from "./AppText";
import { Bead } from "./Bead";
import { SceneLinks } from "./SceneLinks";

type StageProps = {
  /** Shown while no moment is playing. */
  memory: MemoryView;
  moment: Moment | null;
  /** The whole run, to find a size that fits all of it. */
  moments?: Moment[];
  hints?: Hints;
  speed?: number;
};

const MOVE_DURATION = 380;
/** Smaller than this, nobody can read the beads any more. The stage scrolls instead. */
const SMALLEST_SCALE = 0.62;
/** Looking at every moment of a long run would take too long. */
const MOST_SAMPLES = 40;
const NO_MOMENTS: Moment[] = [];

/** Draws what is in memory, and moves the beads when it changes. */
export function Stage({ memory, moment, moments = NO_MOMENTS, hints, speed = 1 }: StageProps) {
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const isStill = useReducedMotion();
  // One size for the whole run, so nothing grows or shrinks while the beads move.
  const scale = useMemo(() => {
    if (width === 0 || height === 0) return 1;
    const distance = Math.max(1, Math.ceil(moments.length / MOST_SAMPLES));
    const samples = moments.filter((_, index) => index % distance === 0).map((sample) => sample.memory);
    const measure = (roomScale: number) =>
      Math.max(...[...samples, memory].map((sample) => createScene({ memory: sample, hints, width: width / roomScale }).height));
    // A smaller scale makes room for more beads in a line, which can make the scene lower.
    const scales = [1, 0.9, 0.8, 0.7, SMALLEST_SCALE];
    return scales.find((candidate) => measure(candidate) * candidate <= height) ?? SMALLEST_SCALE;
  }, [moments, memory, hints, width, height]);
  const scene = useMemo(
    () =>
      width === 0
        ? null
        : createScene({ memory: moment?.memory ?? memory, looked: moment?.looked, hints, width: width / scale }),
    [memory, moment, hints, width, scale],
  );
  /** New beads start where the bead they were copied from was a moment ago. */
  const [shown, setShown] = useState<{ scene: Scene | null; previous: Scene | null }>({ scene, previous: null });
  if (shown.scene !== scene) setShown({ scene, previous: shown.scene });
  const oldPlaces = useMemo(
    () => new Map(shown.previous?.beads.map(({ id, x, y }) => [id, { x, y }])),
    [shown.previous],
  );
  const isEmpty = scene !== null && scene.beads.length === 0 && scene.labels.length === 0;
  const duration = isStill ? 0 : MOVE_DURATION / Math.max(speed, 1);

  return (
    <View style={styles.stage}>
      {scene && scene.calls.length > 0 && (
        <AppText variant="mono" numberOfLines={1} ellipsizeMode="head" maxFontSizeMultiplier={1.2} style={styles.calls}>
          {scene.calls.map((name) => `${name}()`).join(" › ")}
        </AppText>
      )}
      <ScrollView
        style={[styles.fill, SCROLL_STYLE]}
        contentContainerStyle={styles.content}
        onLayout={({ nativeEvent: { layout } }) =>
          setSize({ width: Math.floor(layout.width), height: Math.floor(layout.height) })
        }
      >
        {scene && !isEmpty && (
          <ScrollView horizontal scrollEnabled={scene.width * scale > width + 1} contentContainerStyle={styles.content}>
            <View style={{ width: scene.width * scale, height: scene.height * scale }}>
              <View style={[styles.scene, { width: scene.width, height: scene.height, transform: [{ scale }] }]}>
              <SceneLinks links={scene.links} width={scene.width} height={scene.height} />
              {scene.labels.map((label) => (
                <Label key={label.key} label={label} />
              ))}
              {scene.beads.map((bead) => (
                <Bead
                  key={bead.id}
                  bead={bead}
                  start={oldPlaces.get(bead.id) ?? (bead.origin === null ? null : (oldPlaces.get(bead.origin) ?? null))}
                  duration={duration}
                />
              ))}
              {scene.markers.map((marker) => (
                <Marker key={marker.key} marker={marker} />
              ))}
              </View>
            </View>
          </ScrollView>
        )}
        {isEmpty && (
          <AppText style={styles.empty}>Nothing in memory yet. Create a variable to see it here.</AppText>
        )}
      </ScrollView>
    </View>
  );
}

function Label({ label: { kind, text, value, x, y } }: { label: SceneLabel }) {
  if (kind === "value") {
    return (
      <View accessible accessibilityLabel={`${text} is ${value}`} style={[styles.value, { left: x, top: y }]}>
        <AppText variant="mono" maxFontSizeMultiplier={1} style={styles.valueName}>
          {text}
        </AppText>
        <AppText variant="mono" maxFontSizeMultiplier={1} style={styles.valueText}>
          {value}
        </AppText>
      </View>
    );
  }
  return (
    <AppText
      variant={kind === "title" ? "mono" : "small"}
      maxFontSizeMultiplier={1}
      style={[styles.label, kind === "note" && styles.note, { left: x, top: y }]}
    >
      {text}
    </AppText>
  );
}

const MARKER_WIDTH = 90;

function Marker({ marker: { name, x, y } }: { marker: SceneMarker }) {
  return (
    <View pointerEvents="none" accessible={false} style={[styles.marker, { left: x - MARKER_WIDTH / 2, top: y }]}>
      <AppText variant="mono" maxFontSizeMultiplier={1} numberOfLines={1} style={styles.markerText}>
        {name}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, backgroundColor: COLORS.field },
  fill: { flex: 1 },
  content: { flexGrow: 1 },
  scene: { transformOrigin: "top left" },
  calls: {
    paddingHorizontal: SPACE.large,
    paddingVertical: 4,
    fontSize: 13,
    color: COLORS.turquoise,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  empty: { padding: SPACE.large, color: COLORS.inkMuted },
  label: { position: "absolute", color: COLORS.inkMuted, fontSize: 14, lineHeight: 20 },
  note: { fontSize: 13 },
  value: {
    position: "absolute",
    flexDirection: "row",
    gap: 8,
    height: 28,
    alignItems: "center",
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: COLORS.fieldRaised,
  },
  valueName: { fontSize: 14, lineHeight: 20, color: COLORS.inkMuted },
  valueText: { fontSize: 15, lineHeight: 20, fontFamily: FONTS.monoStrong },
  marker: { position: "absolute", width: MARKER_WIDTH, alignItems: "center" },
  markerText: {
    paddingHorizontal: 3,
    borderRadius: 4,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: FONTS.monoStrong,
    color: COLORS.gold,
    backgroundColor: COLORS.field,
  },
});
