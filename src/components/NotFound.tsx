import { Link, Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS, SPACE } from "@/theme";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { PageHead } from "./PageHead";

export function NotFound() {
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <Stack.Screen options={{ title: "" }} />
      <PageHead title="Page not found" description="There is no page at this address." />
      <AppText variant="headline" accessibilityRole="header">
        This points to nothing
      </AppText>
      <AppText style={styles.text}>There is no page at this address. The lessons are where you left them.</AppText>
      <View style={styles.buttons}>
        <Link dismissTo asChild href="/">
          <Button title="See the lessons" kind="primary" />
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: SPACE.large, gap: SPACE.large, backgroundColor: COLORS.field },
  text: { color: COLORS.inkMuted },
  buttons: { flexDirection: "row" },
});
