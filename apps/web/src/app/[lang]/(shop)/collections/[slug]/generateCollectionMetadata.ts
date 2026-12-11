import type { Metadata } from "next";

import { getLang } from "@/i18n/server/get-lang";
import { getServerT } from "@/i18n/server/get-server-t";
import { publicPageMetadata } from "@/i18n/server/public-page-metadata";
import { routes } from "@/lib/routes";
import { getCollection } from "@/lib/server-api/get-collection";

type Params = PageProps<"/[lang]/collections/[slug]">["params"];

export async function generateCollectionMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const t = await getServerT(params);
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: t("collection.notFound") };
  return publicPageMetadata(routes.collection(slug), await getLang(params), {
    title: collection.title,
    description: collection.description ?? t("collection.description", { title: collection.title }),
  });
}
