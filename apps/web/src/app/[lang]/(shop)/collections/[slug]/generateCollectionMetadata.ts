import type { Metadata } from "next";

import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";
import { getCollection } from "@/lib/server-api";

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
