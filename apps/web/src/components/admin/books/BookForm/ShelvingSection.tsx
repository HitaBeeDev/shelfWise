import { FormField } from "@/components/form/FormField/FormField";
import { Input } from "@/components/ui/Input";

import { GenreSelect } from "./GenreSelect";
import { Section } from "./Section";

export function ShelvingSection() {
  return (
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
  );
}
