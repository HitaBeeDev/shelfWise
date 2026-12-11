import { FormField } from "@/components/form/FormField/FormField";
import { Input } from "@/components/ui/Input";

import type { Upload } from "./CoverField.types";
import { Dropzone } from "./Dropzone";

interface CustomCoverFieldsProps {
  upload: Upload;
  hasCover: boolean;
  onFile: (file: File) => void;
}

export function CustomCoverFields({ upload, hasCover, onFile }: CustomCoverFieldsProps) {
  return (
    <div className="grid gap-4">
      <Dropzone onFile={onFile} upload={upload} compact={hasCover} />
      {!hasCover && upload.state !== "uploading" && (
        <p className="text-xs text-ink-muted">
          Until an image is uploaded, the book keeps its current cover.
        </p>
      )}
      {hasCover && (
        <FormField
          name="customCover.alt"
          label="Alt text"
          required
          hint="What the cover shows, for people using screen readers."
        >
          {(field) => <Input {...field} />}
        </FormField>
      )}
    </div>
  );
}
