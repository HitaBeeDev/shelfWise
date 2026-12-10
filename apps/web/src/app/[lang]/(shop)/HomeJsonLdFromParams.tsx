import { HomeJsonLd } from "@/components/seo/HomeJsonLd";
import { getLang } from "@/i18n/server";

type Params = PageProps<"/[lang]">["params"];

export async function HomeJsonLdFromParams({ params }: { params: Params }) {
  return <HomeJsonLd lang={await getLang(params)} />;
}
