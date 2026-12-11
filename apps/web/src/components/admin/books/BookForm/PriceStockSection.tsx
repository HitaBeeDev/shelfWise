"use client";

import { useFormContext } from "react-hook-form";

import { FormField } from "@/components/form/FormField/FormField";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import type { BookFormValues } from "@/lib/book-form/book-form.types";

import { Section } from "./Section";

export function PriceStockSection() {
  const { register } = useFormContext<BookFormValues>();
  return (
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
        {...register("isActive")}
        label="Active"
        description="Inactive books are hidden from the shop. Past orders keep them."
      />
      <Checkbox
        {...register("outOfPrint")}
        label="Out of print"
        description="The publisher no longer prints this edition. Sold out, the shop says “Out of print” and takes no back-in-stock requests, instead of “Temporarily unavailable”."
      />
    </Section>
  );
}
