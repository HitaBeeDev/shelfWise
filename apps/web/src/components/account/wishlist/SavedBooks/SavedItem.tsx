import type { WishlistItem, WishlistList } from "@shelfwise/shared";

import type { Composition } from "../collection/composition-for";
import { SavedCard } from "./SavedCard";
import { SavedFeature } from "./SavedFeature";
import { SavedRow } from "./SavedRow";

interface SavedItemProps {
  item: WishlistItem;
  list: WishlistList;
  position: number;
  composition: Composition | "list";
  onRemove: () => void;
  onOptions: () => void;
}

export function SavedItem({
  item,
  list,
  position,
  composition,
  onRemove,
  onOptions,
}: SavedItemProps) {
  if (composition === "list")
    return <SavedRow item={item} list={list} onRemove={onRemove} onOptions={onOptions} />;
  if (composition === "feature") {
    return (
      <SavedFeature
        item={item}
        list={list}
        n={position + 1}
        onRemove={onRemove}
        onOptions={onOptions}
      />
    );
  }
  return (
    <SavedCard
      item={item}
      list={list}
      roomy={composition === "gallery"}
      onRemove={onRemove}
      onOptions={onOptions}
    />
  );
}
