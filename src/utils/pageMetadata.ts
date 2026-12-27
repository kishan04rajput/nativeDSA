import type { Metadata } from "expo-router/server";

export type PageInfo = { title: string; description: string };

export const getFullTitle = ({ title }: PageInfo) => `${title} | nativeDSA`;

/** What search engines and link previews read. Written into every page when the site is built. */
export function createMetadata(page: PageInfo): Metadata {
  const title = getFullTitle(page);
  const { description } = page;
  return { title, description, openGraph: { title, description } };
}
