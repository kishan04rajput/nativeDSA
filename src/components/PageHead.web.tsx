import Head from "expo-router/head";
import { getFullTitle, type PageInfo } from "@/utils/pageMetadata";

/** Keeps the title of the tab right while people move from page to page. */
export function PageHead(page: PageInfo) {
  const title = getFullTitle(page);
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={page.description} />
    </Head>
  );
}
