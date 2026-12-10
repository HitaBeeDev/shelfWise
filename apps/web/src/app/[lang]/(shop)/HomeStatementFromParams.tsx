import { HomeStatement } from "@/components/shop/home/HomeStatement";
import { getLang } from "@/i18n/server";

type Params = PageProps<"/[lang]">["params"];

export async function HomeStatementFromParams({ params }: { params: Params }) {
  return <HomeStatement lang={await getLang(params)} />;
}
