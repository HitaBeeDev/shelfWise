"use client";

import {
  SPECIAL_ORDER_NOTE_MAX_LENGTH,
  SPECIAL_ORDER_OPEN_LIMIT,
  type SpecialOrder,
  specialOrderInputSchema,
  type SpecialOrderList,
} from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useUser } from "@/components/providers/AuthProvider";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { useZodForm } from "@/lib/forms";
import { formatDate } from "@/lib/order-status";
import { specialOrderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { SPECIAL_ORDER_STATUS, specialOrderDetails } from "@/lib/special-order";

const EMPTY = { title: "", author: "", isbn: "", format: "ANY", note: "" } as const;

function RequestForm({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  // From a search that found nothing: start with what was searched.
  const params = useSearchParams();
  const title = params.get("title")?.trim().slice(0, 300) ?? "";
  const isbn = params.get("isbn")?.trim().slice(0, 17) ?? "";
  const form = useZodForm(specialOrderInputSchema, {
    defaultValues: { ...EMPTY, title, isbn },
  });

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        const created = await endpoint("specialOrders.create", { body: values });
        queryClient.setQueryData<SpecialOrderList>(specialOrderKeys.mine(userId), (list) =>
          list ? { items: [created, ...list.items] } : list,
        );
        form.reset(EMPTY);
        toast({
          title: "Request sent",
          description: `We'll email you about ${created.title}.`,
          variant: "success",
        });
      }}
      className="grid gap-4 rounded-md border border-line bg-surface p-5 sm:grid-cols-2"
      aria-label="Ask us to order a book"
    >
      <h2 className="font-serif text-2xl sm:col-span-2">Ask us to order a book</h2>
      <FormField name="title" label="Title" required className="sm:col-span-2">
        {(field) => <Input autoComplete="off" {...field} />}
      </FormField>
      <FormField name="author" label="Author">
        {(field) => <Input autoComplete="off" {...field} />}
      </FormField>
      <FormField name="isbn" label="ISBN" hint="If you know it: ISBN-10 or ISBN-13.">
        {(field) => <Input inputMode="numeric" autoComplete="off" spellCheck={false} {...field} />}
      </FormField>
      <FormField name="format" label="Format">
        {(field) => (
          <Select {...field}>
            <option value="ANY">Any format</option>
            <option value="PAPERBACK">Paperback</option>
            <option value="HARDCOVER">Hardcover</option>
          </Select>
        )}
      </FormField>
      <FormField
        name="note"
        label="Anything else?"
        hint={`Edition, language, translator… Up to ${SPECIAL_ORDER_NOTE_MAX_LENGTH} characters.`}
        className="sm:col-span-2"
      >
        {(field) => <Textarea rows={3} {...field} />}
      </FormField>
      <div className="grid gap-3 sm:col-span-2">
        <FormRootError />
        <SubmitButton className="justify-self-start">Send request</SubmitButton>
      </div>
    </Form>
  );
}

function RequestItem({ order, userId }: { order: SpecialOrder; userId: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const status = SPECIAL_ORDER_STATUS[order.status];
  const remove = useMutation({
    mutationFn: () => endpoint("specialOrders.remove", { params: { id: order.id } }),
    onSuccess: () => {
      queryClient.setQueryData<SpecialOrderList>(specialOrderKeys.mine(userId), (list) =>
        list ? { items: list.items.filter((i) => i.id !== order.id) } : list,
      );
      toast({ title: "Request removed", description: order.title, variant: "success" });
    },
    onError: (error) =>
      toast({
        title: "That didn't work",
        description: error instanceof ApiError ? error.message : "Please try again.",
        variant: "error",
      }),
  });

  return (
    <li className="grid gap-3 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <p className="font-medium text-ink">
            {order.title}
            {order.author && <span className="font-normal text-ink-muted"> by {order.author}</span>}
          </p>
          <p className="text-xs text-ink-muted">
            {specialOrderDetails(order)} · asked {formatDate(order.createdAt)}
          </p>
        </div>
        <Badge variant={status.tone}>{status.customer}</Badge>
      </div>
      {order.note && (
        <p className="text-sm whitespace-pre-line text-ink-muted">
          <span className="font-medium text-ink">Your note:</span> {order.note}
        </p>
      )}
      {order.staffNote && (
        <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm whitespace-pre-line text-ink">
          <span className="font-medium">From the shop:</span> {order.staffNote}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {order.book && (
          <Link
            href={routes.book(order.book.slug)}
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            See {order.book.title}
          </Link>
        )}
        <button
          type="button"
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
          aria-label={`${order.status === "OPEN" ? "Withdraw" : "Remove"} the request for ${order.title}`}
          className="rounded-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          {order.status === "OPEN" ? "Withdraw" : "Remove"}
        </button>
      </div>
    </li>
  );
}

/** ★ Special orders (CHECKLIST 25.1): the request form and the customer's requests. */
export function SpecialOrders() {
  const { user } = useUser();
  const userId = user?.id ?? "";
  const query = useQuery({
    queryKey: specialOrderKeys.mine(userId),
    queryFn: ({ signal }) => endpoint("specialOrders.list", { signal }),
    enabled: user !== null,
  });

  const open = query.data?.items.filter((i) => i.status === "OPEN").length ?? 0;

  return (
    <div className="grid gap-8">
      {open >= SPECIAL_ORDER_OPEN_LIMIT ? (
        <p role="status" className="rounded-md border border-line bg-surface p-5 text-ink-muted">
          You have {SPECIAL_ORDER_OPEN_LIMIT} open requests, the most at a time. Wait for an answer,
          or withdraw one below to ask for another book.
        </p>
      ) : (
        <RequestForm userId={userId} />
      )}

      <section className="grid gap-4" aria-labelledby="special-orders-heading">
        <h2 id="special-orders-heading" className="font-serif text-2xl">
          Your requests
        </h2>
        {query.isPending ? (
          <SkeletonGroup label="Loading your requests…" className="grid gap-3">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </SkeletonGroup>
        ) : query.isError ? (
          <ErrorState
            error={query.error}
            title="Couldn't load your requests"
            onRetry={() => void query.refetch()}
          />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No requests yet"
            description="Books you ask for show up here with our answer."
          />
        ) : (
          <ul className="grid gap-3">
            {query.data.items.map((order) => (
              <RequestItem key={order.id} order={order} userId={userId} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
