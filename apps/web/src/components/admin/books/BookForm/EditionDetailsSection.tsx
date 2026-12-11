"use client";

import { EDITION_FEATURE_LABELS, editionFeatureSchema } from "@shelfwise/shared";
import { useFormContext } from "react-hook-form";

import { ReviewsEditor } from "@/components/admin/books/ReviewsEditor";
import { FormField } from "@/components/form/FormField/FormField";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import type { BookFormValues } from "@/lib/book-form/book-form.types";

import { Section } from "./Section";

export function EditionDetailsSection() {
  const { register } = useFormContext<BookFormValues>();
  return (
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
              {...register("editionFeatures")}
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
  );
}
