import { AtkinsonHyperlegibleMono_400Regular } from "@expo-google-fonts/atkinson-hyperlegible-mono/400Regular";
import { AtkinsonHyperlegibleMono_600SemiBold } from "@expo-google-fonts/atkinson-hyperlegible-mono/600SemiBold";
import { AtkinsonHyperlegibleNext_400Regular } from "@expo-google-fonts/atkinson-hyperlegible-next/400Regular";
import { AtkinsonHyperlegibleNext_600SemiBold } from "@expo-google-fonts/atkinson-hyperlegible-next/600SemiBold";
import { useFonts } from "expo-font";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { COLORS, FONTS } from "@/theme";

/** Puts the tabs below a lesson that was opened with a link. */
export const unstable_settings = { anchor: "(tabs)" };

/** Without a dark theme, buttons in the header get a light background on iPhones. */
const THEME = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.field,
    card: COLORS.field,
    text: COLORS.ink,
    border: COLORS.line,
    primary: COLORS.gold,
  },
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [areFontsLoaded, fontError] = useFonts({
    [FONTS.text]: AtkinsonHyperlegibleNext_400Regular,
    [FONTS.textStrong]: AtkinsonHyperlegibleNext_600SemiBold,
    [FONTS.mono]: AtkinsonHyperlegibleMono_400Regular,
    [FONTS.monoStrong]: AtkinsonHyperlegibleMono_600SemiBold,
  });
  // The website shows its text at once. Without the fonts everything still works.
  const isReady = Platform.OS === "web" || areFontsLoaded || fontError !== null;

  useEffect(() => {
    if (isReady) SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <ThemeProvider value={THEME}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.field },
            headerTintColor: COLORS.gold,
            headerTitleStyle: { fontFamily: FONTS.textStrong, color: COLORS.ink },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: "minimal",
            contentStyle: { backgroundColor: COLORS.field },
          }}
        >
          {/* The title is what the back button says to screen readers. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Lessons" }} />
          <Stack.Screen name="learn/[lesson]" options={{ title: "" }} />
          <Stack.Screen name="challenges/[challenge]" options={{ title: "" }} />
          <Stack.Screen name="+not-found" options={{ title: "" }} />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: COLORS.field } });
