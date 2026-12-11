"use client";

import { useState } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";

import type { View } from "../collection/collection.types";
import type { Sort } from "../collection/sort-items";
import { CollectionTabs } from "../CollectionTabs/CollectionTabs";
import { CollectionTools } from "../CollectionTools/CollectionTools";
import { ManageListDialog } from "../ManageListDialog";
import { NewListDialog } from "../NewListDialog";
import { CollectionFallback } from "./CollectionFallback";
import { CollectionPanel } from "./CollectionPanel";
import { NoListsYet } from "./NoListsYet";
import { useCollectionDialogs } from "./use-collection-dialogs";
import { useListSelection } from "./use-list-selection";

/**
 * Reads the one wishlist query every heart in the shop uses, so changes show everywhere
 * without a reload. Switching lists never waits on the network: the data is already cached.
 */
export function WishlistCollection() {
  const wishlist = useWishlist();
  const { lists } = wishlist;
  const { current, shown, leaving, select } = useListSelection(lists);
  const [sort, setSort] = useState<Sort>("recent");
  const [view, setView] = useState<View>("grid");
  const dialogs = useCollectionDialogs();

  if (wishlist.query.isPending || wishlist.query.isError) {
    return (
      <CollectionFallback
        pending={wishlist.query.isPending}
        error={wishlist.query.error}
        onRetry={() => void wishlist.query.refetch()}
      />
    );
  }

  const newList = (
    <NewListDialog
      open={dialogs.dialog === "new"}
      onClose={dialogs.close}
      onCreated={(listId) => {
        dialogs.close();
        select(listId);
      }}
    />
  );

  if (!current || !shown) {
    return (
      <div className="grid gap-5 pt-5 lg:pt-6">
        <NoListsYet listCount={lists.length} onNew={dialogs.openNew} />
        {newList}
      </div>
    );
  }

  return (
    <>
      <CollectionTabs
        lists={lists}
        current={current}
        onSelect={select}
        onNew={dialogs.openNew}
        onManage={dialogs.openManage}
        tools={
          shown.items.length === 0 ? undefined : (
            <CollectionTools
              list={shown}
              sort={sort}
              view={view}
              onSort={setSort}
              onView={setView}
            />
          )
        }
      />
      <CollectionPanel
        currentId={current.id}
        shown={shown}
        lists={lists}
        leaving={leaving}
        sort={sort}
        view={view}
      />
      <ManageListDialog
        key={`${current.id}:${dialogs.manageRound}`}
        list={current}
        open={dialogs.dialog === "manage"}
        onClose={dialogs.close}
      />
      {newList}
    </>
  );
}
