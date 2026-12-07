"use client";

import type {
  ProductSummary,
  WishlistItemUpdateInput,
  WishlistList,
  Wishlists,
  WishlistUpdateInput,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { wishlistKeys } from "@/lib/query-keys";
import { covers, entryFor } from "@/lib/wishlist";

/** A list with an entry taken off (by its saved edition); for the optimistic updates. */
const without = (list: WishlistList, productId: string): WishlistList => ({
  ...list,
  items: list.items.filter((item) => item.productId !== productId),
});
/** A list with every entry standing for this edition taken off (what the heart does). */
const withoutCovering = (list: WishlistList, productId: string): WishlistList => ({
  ...list,
  items: list.items.filter((item) => !covers(item, productId)),
});

/**
 * ★ The account's wishlists (CHECKLIST 25.6), shared by every heart on the page and the
 * Account → Wishlist screen: one query, so a results page with 24 cards asks once.
 *
 * The heart is a one-tap shortcut: filled when the book is on any list, a tap saves it to
 * the main list or takes it off every list. Both are optimistic (the heart fills at once)
 * and roll back with a toast if the API says no. Signed-out readers have no lists:
 * `signedIn` false, and the heart sends them to sign in.
 */
export function useWishlist() {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const key = wishlistKeys.mine(userId ?? "");
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  const errorText = (error: unknown) =>
    error instanceof ApiError ? localize(error.message) : undefined;

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("account.wishlists", { signal }),
    enabled: userId !== null,
    staleTime: 60_000,
  });

  /** Optimistic write: change the cached lists now, put them back if the call fails. */
  const optimistic = async (change: (lists: WishlistList[]) => WishlistList[]) => {
    await queryClient.cancelQueries({ queryKey: key });
    const before = queryClient.getQueryData<Wishlists>(key);
    queryClient.setQueryData<Wishlists>(key, (current) => ({
      lists: change(current?.lists ?? []),
    }));
    return { before };
  };
  const settle = {
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key }),
  };
  const fail =
    (title: string) =>
    (error: unknown, _vars: unknown, context: { before?: Wishlists } | undefined) => {
      queryClient.setQueryData(key, context?.before);
      toast({ title, description: errorText(error), variant: "error" });
    };

  const heart = useMutation({
    mutationFn: async ({
      book,
      on,
      anyFormat,
    }: {
      book: ProductSummary;
      on: boolean;
      anyFormat?: boolean;
    }) => {
      if (on) {
        await endpoint("account.wishlistAdd", { body: { productId: book.id, anyFormat } });
      } else await endpoint("account.wishlistRemove", { params: { productId: book.id } });
    },
    onMutate: ({ book, on, anyFormat }) =>
      optimistic((lists) => {
        if (!on) return lists.map((list) => withoutCovering(list, book.id));
        // The formats arrive with the refetch; until then the entry shows this edition.
        const item = {
          productId: book.id,
          addedAt: new Date().toISOString(),
          note: null,
          anyFormat: anyFormat ?? false,
          book,
          formats: [],
        };
        if (!lists.some((list) => list.isDefault)) {
          // The API makes the main list on first use; a stand-in until it answers.
          return [
            {
              id: "pending",
              name: t("wishToast.defaultName"),
              isDefault: true,
              shareToken: null,
              notify: false,
              items: [item],
            },
            ...lists,
          ];
        }
        return lists.map((list) =>
          list.isDefault ? { ...list, items: [item, ...without(list, book.id).items] } : list,
        );
      }),
    onError: (error, { on }, context) =>
      fail(t(on ? "wishToast.addFailed" : "wishToast.removeFailed"))(error, undefined, context),
    ...settle,
  });

  const createList = useMutation({
    mutationFn: (name: string) => endpoint("account.wishlistCreate", { body: { name } }),
    onSuccess: (list) =>
      queryClient.setQueryData<Wishlists>(key, (current) => ({
        lists: [...(current?.lists ?? []), list],
      })),
    onError: (error) =>
      toast({
        title: t("wishToast.createFailed"),
        description: errorText(error),
        variant: "error",
      }),
    ...settle,
  });

  const updateList = useMutation({
    mutationFn: ({ listId, input }: { listId: string; input: WishlistUpdateInput }) =>
      endpoint("account.wishlistUpdate", { params: { listId }, body: input }),
    onSuccess: (updated) =>
      queryClient.setQueryData<Wishlists>(key, (current) => ({
        lists: (current?.lists ?? []).map((list) => (list.id === updated.id ? updated : list)),
      })),
    onError: (error) =>
      toast({
        title: t("wishToast.changeFailed"),
        description: errorText(error),
        variant: "error",
      }),
    ...settle,
  });

  const deleteList = useMutation({
    mutationFn: (listId: string) => endpoint("account.wishlistDelete", { params: { listId } }),
    onMutate: (listId) => optimistic((lists) => lists.filter((list) => list.id !== listId)),
    onError: fail(t("wishToast.deleteFailed")),
    ...settle,
  });

  const updateItem = useMutation({
    mutationFn: ({
      listId,
      productId,
      input,
    }: {
      listId: string;
      productId: string;
      input: WishlistItemUpdateInput;
    }) => endpoint("account.wishlistItemUpdate", { params: { listId, productId }, body: input }),
    onMutate: ({ listId, productId, input }) =>
      optimistic((lists) => {
        const item = lists
          .find((list) => list.id === listId)
          ?.items.find((i) => i.productId === productId);
        if (!item) return lists;
        const note = input.note === undefined ? item.note : input.note.trim() || null;
        const changed = { ...item, note, anyFormat: input.anyFormat ?? item.anyFormat };
        return lists.map((list) => {
          if (input.moveTo && input.moveTo !== listId) {
            if (list.id === listId) return without(list, productId);
            if (list.id === input.moveTo) {
              const there = list.items.find((i) => i.productId === productId);
              return there ? list : { ...list, items: [changed, ...list.items].sort(byNewest) };
            }
            return list;
          }
          return list.id === listId
            ? { ...list, items: list.items.map((i) => (i.productId === productId ? changed : i)) }
            : list;
        });
      }),
    onError: fail(t("wishToast.bookFailed")),
    ...settle,
  });

  const removeItem = useMutation({
    mutationFn: ({ listId, productId }: { listId: string; productId: string }) =>
      endpoint("account.wishlistItemRemove", { params: { listId, productId } }),
    onMutate: ({ listId, productId }) =>
      optimistic((lists) =>
        lists.map((list) => (list.id === listId ? without(list, productId) : list)),
      ),
    onError: fail(t("wishToast.listRemoveFailed")),
    ...settle,
  });

  const lists = query.data?.lists ?? [];
  const has = (productId: string) => entryFor(lists, productId) !== null;
  return {
    signedIn: userId !== null,
    query,
    lists,
    has,
    /** Where this edition is saved (its own entry, or its title in any format). */
    entryFor: (productId: string) => entryFor(lists, productId),
    toggle: (book: ProductSummary) => heart.mutate({ book, on: !has(book.id) }),
    /** The book page's "Save": this edition, or the title in any format, to the main list. */
    save: (book: ProductSummary, anyFormat: boolean) => heart.mutate({ book, on: true, anyFormat }),
    unsave: (book: ProductSummary) => heart.mutate({ book, on: false }),
    setAnyFormat: (listId: string, productId: string, anyFormat: boolean) =>
      updateItem.mutate({ listId, productId, input: { anyFormat } }),
    createList: (name: string) => createList.mutateAsync(name),
    /**
     * List settings. Each resolves with the saved list once the API has it and rejects
     * if it refuses (the toast is already shown), so a control can show its real state.
     */
    renameList: (listId: string, name: string) =>
      updateList.mutateAsync({ listId, input: { name } }),
    shareList: (listId: string, shared: boolean) =>
      updateList.mutateAsync({ listId, input: { shared } }),
    notifyList: (listId: string, notify: boolean) =>
      updateList.mutateAsync({ listId, input: { notify } }),
    deleteList: (listId: string) => deleteList.mutate(listId),
    setNote: (listId: string, productId: string, note: string) =>
      updateItem.mutate({ listId, productId, input: { note } }),
    moveItem: (listId: string, productId: string, moveTo: string) =>
      updateItem.mutate({ listId, productId, input: { moveTo } }),
    removeItem: (listId: string, productId: string) => removeItem.mutate({ listId, productId }),
  };
}

const byNewest = (a: { addedAt: string }, b: { addedAt: string }) =>
  b.addedAt.localeCompare(a.addedAt);
