import { NotFound } from "@/components/NotFound";
import { PageHead } from "@/components/PageHead";
import { createMetadata } from "@/utils/pageMetadata";

const PAGE = {
  title: "Page not found",
  description: "There is no page at this address.",
};

export const generateMetadata = () => createMetadata(PAGE);

export default function NotFoundScreen() {
  return (
    <>
      <PageHead {...PAGE} />
      <NotFound />
    </>
  );
}
