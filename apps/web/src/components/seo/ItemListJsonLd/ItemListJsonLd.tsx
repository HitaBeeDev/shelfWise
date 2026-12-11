import { JsonLd } from "../JsonLd";
import { itemList } from "./item-list";

export function ItemListJsonLd(props: Parameters<typeof itemList>[0]) {
  return <JsonLd data={itemList(props)} />;
}
