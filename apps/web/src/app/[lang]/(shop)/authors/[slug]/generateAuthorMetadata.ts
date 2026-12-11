import type { Metadata } from "next";

import { getLang } from "@/i18n/server/get-lang";
import { getServerT } from "@/i18n/server/get-server-t";
import { publicPageMetadata } from "@/i18n/server/public-page-metadata";
import { routes } from "@/lib/routes";
import { getAuthor } from "@/lib/server-api/get-author";

type Params = PageProps<"/[lang]/authors/[slug]">["params"];

export async function generateAuthorMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getServerT(params);
  const { slug } = await params;
  const author = await getAuthor(slug);
  if (!author) return { title: t("authorPage.notFound") };
  return publicPageMetadata(routes.author(slug), await getLang(params), {
    title: author.name,
    description: author.bio ?? t("authorPage.description", { name: author.name }),
  });
}
