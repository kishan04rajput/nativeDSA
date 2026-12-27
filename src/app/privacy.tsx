import { Stack } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/AppText";
import { PageHead } from "@/components/PageHead";
import { COLORS, SPACE } from "@/theme";
import { createMetadata } from "@/utils/pageMetadata";

const PARAGRAPHS = [
  "nativeDSA has no accounts, no ads and no tracking. It doesn’t ask for your name, your location or anything else about you.",
  "The code you write runs on your own device. It is never sent anywhere.",
  "Which lessons and challenges you finished is saved on your device only. In the app, it is gone when you delete the app or clear its data. On the website, it is gone when you clear the data of your browser.",
  "The website is hosted by Netlify. Like every web host, Netlify receives technical details such as your IP address when you open a page. The app doesn’t contact any server.",
  "If this ever changes, this page will say so first.",
];

const PAGE = {
  title: "Privacy",
  description: "nativeDSA collects nothing about you.",
};

export const generateMetadata = () => createMetadata(PAGE);

export default function PrivacyScreen() {
  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <PageHead {...PAGE} />
      <Stack.Screen options={{ title: "Privacy" }} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="headline" accessibilityRole="header">
          Nothing is collected
        </AppText>
        {PARAGRAPHS.map((paragraph) => (
          <AppText key={paragraph}>{paragraph}</AppText>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.field },
  content: { padding: SPACE.large, gap: SPACE.medium, maxWidth: 680 },
});
