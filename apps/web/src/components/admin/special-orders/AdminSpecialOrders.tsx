"use client";

import {
  type AdminSpecialOrder,
  SPECIAL_ORDER_NOTE_MAX_LENGTH,
  type SpecialOrderStatus,
  specialOrderStatusSchema,
  type UpdateSpecialOrderInput,
  updateSpecialOrderInputSchema,
  validationErrorDetailsSchema,
} from "@shelfwise/shared";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useId, useState } from "react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { formatDate } from "@/lib/order-status";
import { adminKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { SPECIAL_ORDER_STATUS, specialOrderDetails } from "@/lib/special-order";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

/** `?status=` in the URL; no status shows every request (open ones first). */
function useFilters() {
  const params = useSearchParams();
  const parsed = specialOrderStatusSchema.safeParse(params.get("status"));
  const page = Number(params.get("page"));
  return {
    status: parsed.success ? parsed.data : undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
  };
}

const FILTERS: { status?: SpecialOrderStatus; label: string }[] = [
  { label: "All" },
  { status: "OPEN", label: "Open" },
  { status: "AVAILABLE", label: "Available" },
  { status: "UNAVAILABLE", label: "Unavailable" },
];

function pageHref(status: SpecialOrderStatus | undefined, page: number) {
  const base = routes.admin.specialOrders(status);
  if (page <= 1) return base;
  return `${base}${base.includes("?") ? "&" : "?"}page=${page}`;
}

type Mode = "AVAILABLE" | "UNAVAILABLE";

/** The answer dialog: a catalog ISBN for "available", a reason for "can't get it". */
function AnswerDialog({
  request,
  mode,
  onClose,
}: {
  request: AdminSpecialOrder;
  mode: Mode;
  onClose: () => void;
}) {
  const answer = useAnswer(request);
  const [isbn, setIsbn] = useState(request.isbn ?? "");
  const [staffNote, setStaffNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const isbnId = useId();
  const noteId = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input =
      mode === "AVAILABLE"
        ? { status: mode, isbn: isbn.trim(), staffNote }
        : { status: mode, staffNote };
    const parsed = updateSpecialOrderInputSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    answer.mutate(parsed.data, {
      onSuccess: onClose,
      onError: (error) => {
        const details = validationErrorDetailsSchema.safeParse(
          error instanceof ApiError ? error.details : undefined,
        );
        if (details.success) {
          setErrors(
            Object.fromEntries(
              Object.entries(details.data.fieldErrors).map(([k, v]) => [k, v[0] ?? ""]),
            ),
          );
        }
      },
    });
  };

  const formId = useId();
  return (
    <Dialog
      open
      onClose={onClose}
      title={mode === "AVAILABLE" ? "Mark as available" : "Can't get it"}
      description={
        mode === "AVAILABLE"
          ? `Link the catalog edition of “${request.title}”. ${request.customer.name} gets an email with a link to it.`
          : `${request.customer.name} gets an email with your reason.`
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={answer.isPending}>
            Save and email
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="grid gap-4">
        {mode === "AVAILABLE" && (
          <div className="grid gap-1.5">
            <label htmlFor={isbnId} className="text-sm font-medium text-ink">
              ISBN-13 of the book in the catalog
            </label>
            <Input
              id={isbnId}
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              inputMode="numeric"
              spellCheck={false}
              aria-invalid={Boolean(errors.isbn)}
              aria-describedby={`${isbnId}-hint`}
            />
            <p
              id={`${isbnId}-hint`}
              className={cn("text-xs", errors.isbn ? "text-danger" : "text-ink-muted")}
            >
              {errors.isbn ?? (
                <>
                  Not in the catalog yet?{" "}
                  <Link href={routes.admin.newBook()} className="text-accent hover:underline">
                    Add the book
                  </Link>{" "}
                  first (the ISBN lookup fills it in).
                </>
              )}
            </p>
          </div>
        )}
        <div className="grid gap-1.5">
          <label htmlFor={noteId} className="text-sm font-medium text-ink">
            {mode === "AVAILABLE"
              ? "Note for the customer (optional)"
              : "Why not? (for the customer)"}
          </label>
          <Textarea
            id={noteId}
            rows={3}
            value={staffNote}
            onChange={(e) => setStaffNote(e.target.value)}
            maxLength={SPECIAL_ORDER_NOTE_MAX_LENGTH}
            aria-invalid={Boolean(errors.staffNote)}
            aria-describedby={errors.staffNote ? `${noteId}-error` : undefined}
          />
          {errors.staffNote && (
            <p id={`${noteId}-error`} className="text-xs text-danger">
              {errors.staffNote}
            </p>
          )}
        </div>
      </form>
    </Dialog>
  );
}

function useAnswer(request: AdminSpecialOrder) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: UpdateSpecialOrderInput) =>
      endpoint("admin.specialOrders.update", { params: { id: request.id }, body: input }),
    onSuccess: (updated) => {
      // The row may move to another filter: refetch every list.
      void queryClient.invalidateQueries({ queryKey: adminKeys.specialOrders().slice(0, 2) });
      toast({
        title:
          updated.status === "OPEN"
            ? "Reopened"
            : `Marked ${SPECIAL_ORDER_STATUS[updated.status].staff.toLowerCase()} · customer emailed`,
        description: updated.title,
        variant: "success",
      });
    },
    onError: (error) =>
      toast({
        title: "Couldn't save the answer",
        description: error instanceof ApiError ? error.message : undefined,
        variant: "error",
      }),
  });
}

function RequestCard({ request }: { request: AdminSpecialOrder }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const reopen = useAnswer(request);
  const status = SPECIAL_ORDER_STATUS[request.status];

  return (
    <li className="grid gap-3 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <p className="font-medium text-ink">
            {request.title}
            {request.author && (
              <span className="font-normal text-ink-muted"> by {request.author}</span>
            )}
          </p>
          <p className="text-xs text-ink-muted">{specialOrderDetails(request)}</p>
        </div>
        <Badge variant={status.tone}>{status.staff}</Badge>
      </div>
      <p className="text-sm text-ink-muted">
        {request.customer.name} ·{" "}
        <a href={`mailto:${request.customer.email}`} className="hover:text-accent hover:underline">
          {request.customer.email}
        </a>{" "}
        · asked {formatDate(request.createdAt)}
        {request.answeredAt && ` · answered ${formatDate(request.answeredAt)}`}
      </p>
      {request.note && (
        <p className="text-sm whitespace-pre-line text-ink">
          <span className="font-medium">Customer&apos;s note:</span> {request.note}
        </p>
      )}
      {request.staffNote && (
        <p className="rounded-sm bg-surface-sunken px-3 py-2 text-sm whitespace-pre-line text-ink">
          <span className="font-medium">Our answer:</span> {request.staffNote}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {request.status === "OPEN" ? (
          <>
            <Button size="sm" onClick={() => setMode("AVAILABLE")}>
              Mark available
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setMode("UNAVAILABLE")}>
              Can&apos;t get it
            </Button>
          </>
        ) : (
          <>
            {request.book && (
              <Link
                href={routes.book(request.book.slug)}
                className="text-sm font-medium text-accent underline-offset-4 hover:underline"
              >
                {request.book.title} in the shop
              </Link>
            )}
            <Button
              size="sm"
              variant="ghost"
              loading={reopen.isPending}
              onClick={() => reopen.mutate({ status: "OPEN" })}
            >
              Reopen
            </Button>
          </>
        )}
      </div>
      {mode && <AnswerDialog request={request} mode={mode} onClose={() => setMode(null)} />}
    </li>
  );
}

/** ★ Special orders (CHECKLIST 25.1): the work queue, open requests oldest first. */
export function AdminSpecialOrders() {
  const filters = useFilters();
  const list = useQuery({
    queryKey: adminKeys.specialOrders(filters),
    queryFn: ({ signal }) => endpoint("admin.specialOrders.list", { query: filters, signal }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="grid gap-6">
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.label}
            href={routes.admin.specialOrders(f.status)}
            aria-current={filters.status === f.status ? "page" : undefined}
            className={cn(
              "rounded-full border border-line-strong px-3 py-1 text-sm text-ink hover:bg-surface-sunken",
              "focus-visible:outline-2 focus-visible:outline-ring",
              "aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {list.isPending ? (
        <SkeletonGroup label="Loading requests…" className="grid gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </SkeletonGroup>
      ) : list.isError ? (
        <ErrorState
          error={list.error}
          title="Couldn't load special orders"
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title={filters.status === "OPEN" ? "Nothing waiting" : "No requests here"}
          description="Customers ask from their account (Special orders) or from a search that found nothing."
        />
      ) : (
        <>
          <p className="text-sm text-ink-muted" aria-live="polite">
            {list.data.pageInfo.totalItems}{" "}
            {list.data.pageInfo.totalItems === 1 ? "request" : "requests"}
            {filters.status ? "" : ", open ones first"}, oldest first
          </p>
          <ul
            className={cn("grid gap-3 transition-opacity", list.isPlaceholderData && "opacity-60")}
            aria-busy={list.isPlaceholderData}
          >
            {list.data.items.map((r) => (
              <RequestCard key={r.id} request={r} />
            ))}
          </ul>
          <Pagination
            page={list.data.pageInfo.page}
            totalPages={list.data.pageInfo.totalPages}
            hrefForPage={(p) => pageHref(filters.status, p)}
            className="justify-self-center"
          />
        </>
      )}
    </div>
  );
}
