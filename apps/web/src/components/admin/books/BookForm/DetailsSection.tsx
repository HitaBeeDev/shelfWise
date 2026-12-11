import { bookFormatSchema, languageSchema } from "@shelfwise/shared";

import { FormField } from "@/components/form/FormField/FormField";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { FORMAT_LABEL, LANGUAGE_LABEL } from "@/lib/routes";

import { Section } from "./Section";

export function DetailsSection() {
  return (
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
  );
}
