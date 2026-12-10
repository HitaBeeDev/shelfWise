import type { Metadata } from "next";

import { getServerT } from "@/i18n/server";

type Params = PageProps<"/[lang]/auth/signin">["params"];

export async function generateSignInMetadata({ params }: { params: Params }): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("signin.meta"), robots: { index: false, follow: true } };
}
