"use client";

import { type CollectionFormValues, slugify } from "@shelfwise/shared";
import { useState } from "react";
import { useFormContext } from "react-hook-form";

import { FormField } from "@/components/form/FormField/FormField";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";

import { COLLECTION_KIND_ADMIN } from "../collection-admin/collection-admin.constants";

/** A new collection's address follows its title until someone edits it by hand. */
export function CollectionDetailsFields({ editing }: { editing: boolean }) {
  const form = useFormContext<CollectionFormValues>();
  const [slugTouched, setSlugTouched] = useState(editing);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField name="title" label="Title" required>
        {(field) => (
          <Input
            {...field}
            onChange={(e) => {
              void field.onChange(e);
              if (!slugTouched) {
                form.setValue("slug", slugify(e.target.value).slice(0, 80), {
                  shouldValidate: form.formState.isSubmitted,
                });
              }
            }}
          />
        )}
      </FormField>
      <FormField name="kind" label="Kind" hint="Where it sits on the homepage.">
        {(field) => (
          <Select {...field}>
            {Object.entries(COLLECTION_KIND_ADMIN).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField
        name="slug"
        label="Address"
        required
        hint="/collections/… Lowercase letters, digits and hyphens. Changing it breaks old links."
      >
        {(field) => (
          <Input
            spellCheck={false}
            {...field}
            onChange={(e) => {
              setSlugTouched(true);
              void field.onChange(e);
            }}
          />
        )}
      </FormField>
      <div className="grid gap-3 min-[26rem]:grid-cols-2">
        <FormField name="startsOn" label="Shows from" hint="Empty: right away.">
          {(field) => <Input type="date" {...field} />}
        </FormField>
        <FormField name="endsOn" label="Until" hint="Empty: no end." deps={["startsOn"]}>
          {(field) => <Input type="date" {...field} />}
        </FormField>
      </div>
      <FormField
        name="description"
        label="Description"
        hint="One or two sentences under the title. Up to 300 characters."
        className="sm:col-span-2"
      >
        {(field) => <Textarea rows={2} {...field} />}
      </FormField>
    </div>
  );
}
