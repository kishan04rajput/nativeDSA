import { useLocalSearchParams } from "expo-router";
import { ChallengePlayer } from "@/components/ChallengePlayer";
import { NotFound } from "@/components/NotFound";
import { PageHead } from "@/components/PageHead";
import { CHALLENGES, findChallenge } from "@/content/challenges";
import type { Challenge } from "@/content/types";
import { createMetadata, type PageInfo } from "@/utils/pageMetadata";

const describePage = ({ title, summary }: Challenge): PageInfo => ({
  title: `${title}, a C++ challenge`,
  description: summary,
});

export function generateStaticParams() {
  return CHALLENGES.map(({ slug }) => ({ challenge: slug }));
}

export function generateMetadata(_request: unknown, { challenge: slug }: Record<string, string | string[]>) {
  const challenge = findChallenge(String(slug));
  return challenge ? createMetadata(describePage(challenge)) : {};
}

export default function ChallengeScreen() {
  const { challenge: slug } = useLocalSearchParams<{ challenge: string }>();
  const challenge = findChallenge(slug);
  if (!challenge) return <NotFound />;
  return (
    <>
      <PageHead {...describePage(challenge)} />
      <ChallengePlayer key={slug} challenge={challenge} />
    </>
  );
}
