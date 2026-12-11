import { HomeJsonLd } from "@/components/seo/HomeJsonLd/HomeJsonLd";
import { getLang } from "@/i18n/server/get-lang";

type Params = PageProps<"/[lang]">["params"];

export async function HomeJsonLdFromParams({ params }: { params: Params }) {
  return <HomeJsonLd lang={await getLang(params)} />;
}
