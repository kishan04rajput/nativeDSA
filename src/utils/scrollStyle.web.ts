import type { ViewStyle } from "react-native";

/**
 * Keeps room for the scrollbar, also while there is none. Otherwise it can make text wrap,
 * which changes the height, which hides the scrollbar again, and so on without an end.
 */
export const SCROLL_STYLE = { scrollbarGutter: "stable", scrollbarWidth: "thin" } as ViewStyle;
