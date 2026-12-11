"use client";

import type { AdminBook } from "@shelfwise/shared";

import { Form } from "@/components/form/Form";
import { bookFormSchema } from "@/lib/book-form/book-form-schema";
import { EMPTY_BOOK_FORM } from "@/lib/book-form/empty-book-form";
import { toBookFormValues } from "@/lib/book-form/to-book-form-values";
import { useZodForm } from "@/lib/forms/use-zod-form";

import { CoverField } from "../CoverField/CoverField";
import { BookFormActions } from "./BookFormActions";
import { DetailsSection } from "./DetailsSection";
import { EditionDetailsSection } from "./EditionDetailsSection";
import { EditionSection } from "./EditionSection";
import { PriceStockSection } from "./PriceStockSection";
import { Section } from "./Section";
import { ShelvingSection } from "./ShelvingSection";
import { useSaveBook } from "./use-save-book";

/** All rules come from the shared schema (see lib/book-form). */
export function BookForm({ book }: { book?: AdminBook }) {
  const form = useZodForm(bookFormSchema, {
    defaultValues: book ? toBookFormValues(book) : EMPTY_BOOK_FORM,
  });
  const save = useSaveBook(book, (saved) => form.reset(toBookFormValues(saved)));

  return (
    <Form
      form={form}
      aria-label={book ? `Edit ${book.title}` : "New book"}
      className="grid gap-8"
      onSubmit={save}
    >
      <EditionSection currentWorkId={book?.workId} />
      <Section
        title="Cover"
        description="Shown on book cards, the book page and in search results."
      >
        <CoverField />
      </Section>
      <DetailsSection />
      <EditionDetailsSection />
      <ShelvingSection />
      <PriceStockSection />
      <BookFormActions book={book} />
    </Form>
  );
}
