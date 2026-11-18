"use client";

import {
  type AdminBook,
  bookFormatSchema,
  EDITION_FEATURE_LABELS,
  editionFeatureSchema,
  languageSchema,
} from "@shelfwise/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";

import { ReviewsEditor } from "@/components/admin/books/ReviewsEditor";
import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { buttonClasses } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { endpoint } from "@/lib/api";
import { bookFormSchema, EMPTY_BOOK_FORM, toBookFormValues } from "@/lib/book-form";
import { useZodForm } from "@/lib/forms";
import { adminKeys, bookKeys, genreKeys } from "@/lib/query-keys";
import { FORMAT_LABEL, LANGUAGE_LABEL, routes } from "@/lib/routes";

import { AuthorPicker, WorkPicker } from "./BookPickers";
import { CoverField } from "./CoverField";
import { FillFromIsbn } from "./FillFromIsbn";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5 border-b border-line pb-8 last-of-type:border-b-0 lg:grid-cols-[14rem_1fr] lg:gap-10">
      <div className="grid content-start gap-1">
        <h2 className="font-serif text-xl">{title}</h2>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      <div className="grid content-start gap-5">{children}</div>
    </section>
  );
}

/**
 * The genre dropdown. Its options load after the form has its values, and a native
 * <select> can't show a value it has no option for yet: connected too early, it showed
 * "Choose a genre" on every edit page. So until the options exist, a disabled stand-in
 * that isn't connected to the form; the real one connects once they do, and React Hook
 * Form gives it the stored genre then.
 */
function GenreSelect({ ref, name, onChange, onBlur, ...props }: ComponentProps<typeof Select>) {
  const genres = useQuery({
    queryKey: genreKeys.all,
    queryFn: ({ signal }) => endpoint("genres.tree", { signal }),
  });
  if (!genres.data) {
    return (
      <Select {...props} disabled aria-busy={genres.isPending}>
        <option value="">
          {genres.isError ? "Couldn't load the genres. Reload the page." : "Loading genres…"}
        </option>
      </Select>
    );
  }
  return (
    <Select {...props} ref={ref} name={name} onChange={onChange} onBlur={onBlur}>
      <option value="">Choose a genre</option>
      {genres.data.map((parent) =>
        parent.children.length > 0 ? (
          <optgroup key={parent.id} label={parent.name}>
            <option value={parent.id}>{parent.name} (all)</option>
            {parent.children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </optgroup>
        ) : (
          <option key={parent.id} value={parent.id}>
            {parent.name}
          </option>
        ),
      )}
    </Select>
  );
}

/** Create or edit an edition. All rules come from the shared schema (see lib/book-form.ts). */
export function BookForm({ book }: { book?: AdminBook }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const form = useZodForm(bookFormSchema, {
    defaultValues: book ? toBookFormValues(book) : EMPTY_BOOK_FORM,
  });

  return (
    <Form
      form={form}
      aria-label={book ? `Edit ${book.title}` : "New book"}
      className="grid gap-8"
      onSubmit={async (input) => {
        const saved = book
          ? await endpoint("admin.books.update", { params: { id: book.id }, body: input })
          : await endpoint("admin.books.create", { body: input });
        queryClient.setQueryData(adminKeys.book(saved.id), saved);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: adminKeys.all }),
          queryClient.invalidateQueries({ queryKey: bookKeys.all }),
        ]);
        toast({
          title: book ? "Changes saved" : "Book created",
          description: saved.title,
          variant: "success",
        });
        if (book) form.reset(toBookFormValues(saved));
        else router.push(routes.admin.book(saved.id));
      }}
    >
      <Section title="Edition" description="The exact book being sold: one ISBN, one format.">
        <FormField
          name="isbn"
          label="ISBN-13"
          required
          hint="13 digits starting with 978 or 979. Hyphens are fine."
        >
          {(field) => (
            <Input {...field} inputMode="numeric" autoComplete="off" className="font-mono" />
          )}
        </FormField>
        <FillFromIsbn />
        <FormField name="title" label="Title" required>
          {(field) => <Input {...field} />}
        </FormField>
        <FormField name="subtitle" label="Subtitle">
          {(field) => <Input {...field} />}
        </FormField>
        <AuthorPicker />
        <WorkPicker currentWorkId={book?.workId} />
      </Section>

      <Section
        title="Cover"
        description="Shown on book cards, the book page and in search results."
      >
        <CoverField />
      </Section>

      <Section title="Details">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField name="format" label="Format" required>
            {(field) => (
              <Select {...field}>
                {bookFormatSchema.options.map((f) => (
                  <option key={f} value={f}>
                    {FORMAT_LABEL[f]}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField name="language" label="Language" required>
            {(field) => (
              <Select {...field}>
                {languageSchema.options.map((l) => (
                  <option key={l} value={l}>
                    {LANGUAGE_LABEL[l]}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField name="pages" label="Pages" required>
            {(field) => <Input {...field} inputMode="numeric" />}
          </FormField>
          <FormField name="publishedYear" label="Year published" required>
            {(field) => <Input {...field} inputMode="numeric" placeholder="2024" />}
          </FormField>
          <FormField name="publisher" label="Publisher" required className="sm:col-span-2">
            {(field) => <Input {...field} />}
          </FormField>
        </div>
        <FormField name="description" label="Description" required>
          {(field) => <Textarea {...field} rows={6} />}
        </FormField>
      </Section>

      <Section
        title="Edition details"
        description="Optional. Shown on the book page only when filled in."
      >
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium text-ink">This edition is</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {editionFeatureSchema.options.map((feature) => (
              <Checkbox
                key={feature}
                {...form.register("editionFeatures")}
                value={feature}
                label={EDITION_FEATURE_LABELS[feature]}
              />
            ))}
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-3">
          <FormField name="heightCm" label="Height (cm)">
            {(field) => <Input {...field} inputMode="decimal" placeholder="21" />}
          </FormField>
          {/* "All three or none" is reported on Height: these re-check it. */}
          <FormField name="widthCm" label="Width (cm)" deps={["heightCm"]}>
            {(field) => <Input {...field} inputMode="decimal" placeholder="13,5" />}
          </FormField>
          <FormField name="depthCm" label="Depth (cm)" deps={["heightCm"]}>
            {(field) => <Input {...field} inputMode="decimal" placeholder="2,4" />}
          </FormField>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField name="weightGrams" label="Weight (g)">
            {(field) => <Input {...field} inputMode="numeric" placeholder="480" />}
          </FormField>
          <FormField
            name="readingAgeMin"
            label="Reading age from"
            hint="The youngest reader it's meant for, e.g. 12 for “ab 12 Jahren”."
          >
            {(field) => <Input {...field} inputMode="numeric" placeholder="12" />}
          </FormField>
        </div>
        <ReviewsEditor />
      </Section>

      <Section
        title="Shelving"
        description="Where the book appears in the catalog and what search can match it on."
      >
        <FormField name="genreId" label="Genre" required>
          {(field) => <GenreSelect {...field} />}
        </FormField>
        <FormField
          name="tags"
          label="Subjects"
          hint="Separated by commas, e.g. winter, small town, friendship."
        >
          {(field) => <Input {...field} />}
        </FormField>
      </Section>

      <Section
        title="Price & stock"
        description="Fixed book price (Buchpreisbindung): one price, incl. 7% VAT, no discounts."
      >
        <div className="grid gap-5 sm:grid-cols-3">
          <FormField name="price" label="Price (€)" required hint="Incl. 7% VAT.">
            {(field) => <Input {...field} inputMode="decimal" placeholder="12,90" />}
          </FormField>
          <FormField name="stock" label="In stock" required>
            {(field) => <Input {...field} inputMode="numeric" />}
          </FormField>
          <FormField
            name="lowStockThreshold"
            label="Low-stock alert at"
            required
            hint="Warn when stock falls to this."
          >
            {(field) => <Input {...field} inputMode="numeric" />}
          </FormField>
        </div>
        <Checkbox
          {...form.register("isActive")}
          label="Active"
          description="Inactive books are hidden from the shop. Past orders keep them."
        />
        <Checkbox
          {...form.register("outOfPrint")}
          label="Out of print"
          description="The publisher no longer prints this edition. Sold out, the shop says “Out of print” and takes no back-in-stock requests, instead of “Temporarily unavailable”."
        />
      </Section>

      <div className="sticky bottom-0 -mx-4 grid gap-3 border-t border-line bg-paper/95 px-4 py-4 backdrop-blur-sm sm:-mx-8 sm:px-8">
        <FormRootError />
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>{book ? "Save changes" : "Create book"}</SubmitButton>
          <Link href={routes.admin.books()} className={buttonClasses({ variant: "ghost" })}>
            Cancel
          </Link>
          {book && (
            <Link
              href={routes.book(book.slug)}
              className="ml-auto text-sm text-accent underline-offset-4 hover:underline"
            >
              View in shop
            </Link>
          )}
        </div>
      </div>
    </Form>
  );
}
