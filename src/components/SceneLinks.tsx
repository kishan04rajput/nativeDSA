import { memo } from "react";
import { StyleSheet } from "react-native";
import Svg, { G, Path, Rect, Text } from "react-native-svg";
import type { SceneLink } from "@/scene/types";
import { COLORS, FONTS } from "@/theme";

type SceneLinksProps = { links: SceneLink[]; width: number; height: number };

const STROKE_WIDTHS: Record<SceneLink["kind"], number> = { thread: 3, arrow: 2.5, edge: 2.5 };

/** Threads, arrows and edges, behind the beads. */
export const SceneLinks = memo(function SceneLinks({ links, width, height }: SceneLinksProps) {
  return (
    <Svg width={width} height={height} style={styles.links}>
      {links.map((link) => {
        const { key, points, kind, isDim, isStrong, text } = link;
        const color = isStrong ? COLORS.gold : isDim ? COLORS.line : COLORS.inkMuted;
        const [start, end] = [points[0], points[points.length - 1]];
        const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
        return (
          <G key={key}>
            <Path
              d={points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join("")}
              stroke={color}
              strokeWidth={STROKE_WIDTHS[kind] + (isStrong ? 1 : 0)}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {kind === "arrow" && <Path d={createArrowHead(points)} fill={color} />}
            {text !== undefined && (
              <>
                <Rect
                  x={middle.x - text.length * 4.5 - 4}
                  y={middle.y - 10}
                  width={text.length * 9 + 8}
                  height={20}
                  rx={6}
                  fill={COLORS.field}
                />
                <Text
                  x={middle.x}
                  y={middle.y + 5}
                  textAnchor="middle"
                  fontFamily={FONTS.monoStrong}
                  fontSize={14}
                  fill={isStrong ? COLORS.gold : COLORS.ink}
                >
                  {text}
                </Text>
              </>
            )}
          </G>
        );
      })}
    </Svg>
  );
});

function createArrowHead(points: SceneLink["points"]): string {
  const end = points[points.length - 1];
  const before = points[points.length - 2];
  const angle = Math.atan2(end.y - before.y, end.x - before.x);
  const corner = (turn: number) => {
    const x = end.x - 10 * Math.cos(angle + turn);
    const y = end.y - 10 * Math.sin(angle + turn);
    return `L${x} ${y}`;
  };
  return `M${end.x} ${end.y}${corner(0.45)}${corner(-0.45)}Z`;
}

const styles = StyleSheet.create({ links: { position: "absolute", left: 0, top: 0 } });
