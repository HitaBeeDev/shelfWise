import { loadMoods } from "@/components/shop/home/home-data/load-moods";
import { MoodRoom } from "@/components/shop/home/MoodRoom/MoodRoom";
import { getLang } from "@/i18n/server/get-lang";

type Params = PageProps<"/[lang]">["params"];

export async function MoodRoomFromParams({ params }: { params: Params }) {
  const moods = await loadMoods(await getLang(params));
  return moods.length > 0 ? <MoodRoom moods={moods} /> : null;
}
