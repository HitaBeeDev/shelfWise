import { HomeStatement } from "@/components/shop/home/HomeStatement/HomeStatement";
import { getLang } from "@/i18n/server/get-lang";

type Params = PageProps<"/[lang]">["params"];

export async function HomeStatementFromParams({ params }: { params: Params }) {
  return <HomeStatement lang={await getLang(params)} />;
}
