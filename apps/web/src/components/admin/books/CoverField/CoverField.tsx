"use client";

import { useId, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { BookCover } from "@/components/shop/BookCover/BookCover";
import type { BookFormValues } from "@/lib/book-form/book-form.types";

import { ChoiceOption } from "../ChoiceOption";
import { CustomCoverFields } from "./CustomCoverFields";
import { defaultCoverAlt } from "./default-cover-alt";
import { useCoverUpload } from "./use-cover-upload";

type CustomCover = NonNullable<BookFormValues["customCover"]>;

export function CoverField() {
  const { control, setValue, getValues } = useFormContext<BookFormValues>();
  const [coverId, customCover, title, authors] = useWatch({
    control,
    name: ["coverId", "customCover", "title", "authors"],
  });
  const [wantCustom, setWantCustom] = useState(customCover !== null);
  // The last upload, so switching to Open Library and back doesn't lose it.
  const [lastUpload, setLastUpload] = useState<CustomCover | null>(customCover);
  const name = useId();
  const setCover = (cover: CustomCover | null) =>
    setValue("customCover", cover, { shouldDirty: true });
  const { upload, start, cancel } = useCoverUpload((image) => {
    const alt =
      getValues("customCover")?.alt ||
      defaultCoverAlt(getValues("title"), getValues("authors")[0]?.name);
    setCover({ ...image, alt });
    setLastUpload({ ...image, alt });
  });

  const choose = (custom: boolean) => {
    setWantCustom(custom);
    if (!custom) {
      cancel();
      setCover(null);
    } else if (lastUpload) {
      setCover(lastUpload);
    }
  };

  return (
    <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
      <div className="w-32">
        <BookCover
          // A new source gets a fresh component, so an earlier load error doesn't stick.
          key={customCover?.url ?? coverId ?? "generated"}
          title={title || "Untitled"}
          authorNames={authors.map((a) => a.name).join(", ")}
          coverId={coverId}
          imageUrl={customCover?.url}
          sizes="128px"
        />
      </div>
      <div className="grid content-start gap-4">
        <fieldset className="grid gap-1">
          <legend className="mb-1.5 text-sm font-medium text-ink">Cover</legend>
          <ChoiceOption
            name={name}
            checked={!wantCustom}
            label={coverId ? "Open Library cover" : "Generated cover"}
            hint={
              coverId
                ? "The cover Open Library has for this edition."
                : "No Open Library cover: the shop draws one from the title and genre."
            }
            onChoose={() => choose(false)}
          />
          <ChoiceOption
            name={name}
            checked={wantCustom}
            label="Custom image"
            hint="Upload your own, e.g. a sharper scan."
            onChoose={() => choose(true)}
          />
        </fieldset>
        {wantCustom && (
          <CustomCoverFields
            upload={upload}
            hasCover={Boolean(customCover)}
            onFile={(f) => void start(f)}
          />
        )}
      </div>
    </div>
  );
}
