import { getT } from "../messages/get-t";
import { getLang } from "./get-lang";

/** `const t = await getServerT(params)` in pages and `generateMetadata`. */
export async function getServerT(params: Promise<{ lang: string }>) {
  return getT(await getLang(params));
}
