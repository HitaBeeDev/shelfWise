import type { Metadata } from "next";

import { getServerT } from "@/i18n/server";

type Params = PageProps<"/[lang]/auth/register">["params"];

export async function generateRegisterMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("register.meta"), robots: { index: false, follow: true } };
}
