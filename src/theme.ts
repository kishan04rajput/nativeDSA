export const COLORS = {
  field: "#2a1433",
  fieldDeep: "#190a20",
  fieldRaised: "#3d224a",
  line: "#6b4b7a",
  ink: "#fcf3ec",
  inkMuted: "#cfbad3",
  gold: "#ffc145",
  coral: "#ff8d78",
  turquoise: "#55d6c9",
  alarm: "#ff9d9d",
  relief: "#a8e89a",
} as const;

export const FONTS = {
  text: "AtkinsonHyperlegibleNext_400Regular",
  textStrong: "AtkinsonHyperlegibleNext_600SemiBold",
  mono: "AtkinsonHyperlegibleMono_400Regular",
  monoStrong: "AtkinsonHyperlegibleMono_600SemiBold",
} as const;

export const SPACE = { small: 8, medium: 12, large: 20 } as const;

export const RADIUS = 6;

/** The smallest size that a finger hits reliably. */
export const TOUCH_SIZE = 44;
