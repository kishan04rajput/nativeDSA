import { FlashList } from "@shopify/flash-list";
import { Link } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/AppText";
import { Button } from "@/components/Button";
import { PageHead } from "@/components/PageHead";
import { RowLink } from "@/components/RowLink";
import { Stage } from "@/components/Stage";
import { LESSONS } from "@/content/lessons";
import type { Lesson } from "@/content/types";
import { useDemo } from "@/hooks/useDemo";
import { useCompletedLessons } from "@/progress/completed-lessons";
import { COLORS, SPACE } from "@/theme";
import { createMetadata } from "@/utils/pageMetadata";
import { SCROLL_STYLE } from "@/utils/scrollStyle";

type Row =
  | { kind: "track"; key: string; title: string; lessons: Lesson[] }
  | { kind: "lesson"; key: string; lesson: Lesson; isFirst: boolean; isLast: boolean };

const ROWS = LESSONS.flatMap((lesson, index): Row[] => {
  const isFirst = LESSONS[index - 1]?.track !== lesson.track;
  const isLast = LESSONS[index + 1]?.track !== lesson.track;
  const row: Row = { kind: "lesson", key: lesson.slug, lesson, isFirst, isLast };
  if (!isFirst) return [row];
  const lessons = LESSONS.filter(({ track }) => track === lesson.track);
  return [{ kind: "track", key: lesson.track, title: lesson.track, lessons }, row];
});

const PAGE = {
  title: "Learn data structures and algorithms in C++",
  description: "Write C++ and watch your data move like beads on a thread. Sorting, searching, trees, graphs and more.",
};

export const generateMetadata = () => createMetadata(PAGE);

export default function LessonsScreen() {
  const completed = useCompletedLessons();
  const nextLesson = LESSONS.find(({ slug, track }) => track !== "C++ and STL" && !completed.includes(slug)) ?? LESSONS[0];

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>
      <PageHead {...PAGE} />
      <FlashList
        style={SCROLL_STYLE}
        data={ROWS}
        extraData={completed}
        keyExtractor={({ key }) => key}
        getItemType={({ kind }) => kind}
        ListHeaderComponent={<Hero nextLesson={nextLesson} hasStarted={completed.length > 0} />}
        ListFooterComponent={<Footer />}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          if (item.kind === "track") {
            const count = item.lessons.filter(({ slug }) => completed.includes(slug)).length;
            return (
              <View style={styles.track}>
                <AppText variant="title" accessibilityRole="header">
                  {item.title}
                </AppText>
                <AppText variant="small">
                  {item.title === "C++ and STL"
                    ? "Skip this if you know C++ already."
                    : `${count} of ${item.lessons.length} finished`}
                </AppText>
              </View>
            );
          }
          const { slug, title, summary } = item.lesson;
          return (
            <RowLink
              href={{ pathname: "/learn/[lesson]", params: { lesson: slug } }}
              title={title}
              summary={summary}
              isDone={completed.includes(slug)}
              doneText="Finished"
              isFirst={item.isFirst}
              isLast={item.isLast}
            />
          );
        }}
      />
    </SafeAreaView>
  );
}

function Hero({ nextLesson, hasStarted }: { nextLesson: Lesson; hasStarted: boolean }) {
  const { memory, moment, line } = useDemo();
  return (
    <View style={styles.hero}>
      <AppText variant="headline" accessibilityRole="header">
        Write C++. Watch the beads move.
      </AppText>
      <AppText style={styles.muted}>
        Every value is a bead, and every array is a thread. You learn an algorithm by typing it, one line at a time.
      </AppText>
      <View style={styles.demo}>
        <Stage memory={memory} moment={moment} />
        <AppText variant="mono" numberOfLines={1} style={styles.demoLine}>
          {line}
        </AppText>
      </View>
      <View style={styles.buttons}>
        <Link asChild href={{ pathname: "/learn/[lesson]", params: { lesson: nextLesson.slug } }}>
          <Button title={hasStarted ? `Go on: ${nextLesson.title}` : `Start with ${nextLesson.title.toLowerCase()}`} kind="primary" />
        </Link>
      </View>
    </View>
  );
}

function Footer() {
  return (
    <View style={styles.footer}>
      <AppText variant="small">
        nativeDSA runs a part of C++ by itself, so it works without internet. Your progress stays on this device.
      </AppText>
      <Link href="/privacy" accessibilityRole="link">
        <AppText variant="small" style={styles.link}>
          Privacy
        </AppText>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.field },
  list: { paddingBottom: SPACE.large },
  hero: { width: "100%", maxWidth: 760, padding: SPACE.large, gap: SPACE.medium },
  muted: { color: COLORS.inkMuted },
  demo: {
    height: 268,
    marginVertical: SPACE.small,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    overflow: "hidden",
  },
  demoLine: { paddingHorizontal: SPACE.large, paddingVertical: 10, backgroundColor: COLORS.fieldDeep },
  buttons: { flexDirection: "row" },
  track: { paddingHorizontal: SPACE.large, paddingTop: 28, paddingBottom: SPACE.small },
  footer: { padding: SPACE.large, paddingTop: 36, gap: SPACE.small, maxWidth: 640 },
  link: { color: COLORS.gold, textDecorationLine: "underline" },
});
