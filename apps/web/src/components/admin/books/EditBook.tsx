"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button-classes";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { adminKeys } from "@/lib/query-keys/admin-keys";
import { routes } from "@/lib/routes";

import { AdminPageHeader } from "../AdminPageHeader";
import { BookForm } from "./BookForm/BookForm";

export function EditBook({ id }: { id: string }) {
  const query = useQuery({
    queryKey: adminKeys.book(id),
    queryFn: ({ signal }) => endpoint("admin.books.get", { params: { id }, signal }),
  });

  if (query.isPending) {
    return (
      <SkeletonGroup label="Loading the book…" className="grid gap-6">
        <Skeleton className="h-12 w-80" />
        <Skeleton className="h-96 w-full" />
      </SkeletonGroup>
    );
  }
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.statusCode === 404) {
      return (
        <EmptyState
          title="Book not found"
          description="It may have been removed, or the link is wrong."
          action={
            <Link href={routes.admin.books()} className={buttonClasses({ variant: "secondary" })}>
              All books
            </Link>
          }
        />
      );
    }
    return (
      <ErrorState
        error={query.error}
        title="Couldn't load this book"
        onRetry={() => void query.refetch()}
      />
    );
  }

  const book = query.data;
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title={book.title}
        description={
          <>
            {book.authorNames} · <span className="font-mono">{book.isbn}</span>
          </>
        }
      />
      {/* key: a fresh form when another book is opened */}
      <BookForm key={book.id} book={book} />
    </div>
  );
}
