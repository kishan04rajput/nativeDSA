import { FlashList } from "@shopify/flash-list";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/AppText";
import { PageHead } from "@/components/PageHead";
import { RowLink } from "@/components/RowLink";
import { CHALLENGES } from "@/content/challenges";
import { useBestResults } from "@/progress/solved-challenges";
import { describeTries } from "@/session/challenge-session";
import { COLORS, SPACE } from "@/theme";
import { createMetadata } from "@/utils/pageMetadata";
import { SCROLL_STYLE } from "@/utils/scrollStyle";

const PAGE = {
  title: "C++ challenges",
  description: "Reach the goal with your own C++ code. Any way that works counts.",
};

export const generateMetadata = () => createMetadata(PAGE);

export default function ChallengesScreen() {
  const results = useBestResults();
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>
      <PageHead {...PAGE} />
      <FlashList
        style={SCROLL_STYLE}
        data={CHALLENGES}
        extraData={results}
        keyExtractor={({ slug }) => slug}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.heading}>
            <AppText variant="headline" accessibilityRole="header">
              Challenges
            </AppText>
            <AppText style={styles.muted}>
              Make your beads match the goal. No steps this time, and any way that works counts.
            </AppText>
          </View>
        }
        renderItem={({ item: { slug, title, summary }, index }) => (
          <RowLink
            href={{ pathname: "/challenges/[challenge]", params: { challenge: slug } }}
            title={title}
            summary={summary}
            isDone={results[slug] !== undefined}
            doneText={`Solved on ${describeTries(results[slug] ?? 1)}`}
            isFirst={index === 0}
            isLast={index === CHALLENGES.length - 1}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.field },
  list: { paddingBottom: SPACE.large },
  heading: { padding: SPACE.large, gap: SPACE.medium, maxWidth: 640 },
  muted: { color: COLORS.inkMuted },
});
