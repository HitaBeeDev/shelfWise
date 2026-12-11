import { FormField } from "@/components/form/FormField/FormField";
import { Input } from "@/components/ui/Input";

import { AuthorPicker } from "../BookPickers/AuthorPicker";
import { WorkPicker } from "../BookPickers/WorkPicker";
import { FillFromIsbn } from "../FillFromIsbn/FillFromIsbn";
import { Section } from "./Section";

export function EditionSection({ currentWorkId }: { currentWorkId: string | undefined }) {
  return (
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
      <WorkPicker currentWorkId={currentWorkId} />
    </Section>
  );
}
