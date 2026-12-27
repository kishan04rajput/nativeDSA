import { useLocalSearchParams } from "expo-router";
import { LessonPlayer } from "@/components/LessonPlayer";
import { NotFound } from "@/components/NotFound";
import { PageHead } from "@/components/PageHead";
import { findLesson, LESSONS } from "@/content/lessons";
import type { Lesson } from "@/content/types";
import { createMetadata, type PageInfo } from "@/utils/pageMetadata";

const describePage = ({ title, summary }: Lesson): PageInfo => ({ title: `${title} in C++`, description: summary });

export function generateStaticParams() {
  return LESSONS.map(({ slug }) => ({ lesson: slug }));
}

export function generateMetadata(_request: unknown, { lesson: slug }: Record<string, string | string[]>) {
  const lesson = findLesson(String(slug));
  return lesson ? createMetadata(describePage(lesson)) : {};
}

export default function LessonScreen() {
  const { lesson: slug } = useLocalSearchParams<{ lesson: string }>();
  const lesson = findLesson(slug);
  if (!lesson) return <NotFound />;
  return (
    <>
      <PageHead {...describePage(lesson)} />
      <LessonPlayer key={slug} lesson={lesson} />
    </>
  );
}
