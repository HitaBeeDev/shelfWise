import { Bestsellers } from "@/components/shop/home/Bestsellers";
import { getLang } from "@/i18n/server/get-lang";

type Params = PageProps<"/[lang]">["params"];

export async function BestsellersFromParams({ params }: { params: Params }) {
  return <Bestsellers lang={await getLang(params)} />;
}
