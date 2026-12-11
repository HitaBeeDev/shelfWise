"use client";

import { useT } from "@/i18n/client/use-t";

import { BookOptionContent } from "./BookOptionContent";
import { ExampleOptionContent } from "./ExampleOptionContent";
import { HistoryOptionContent } from "./HistoryOptionContent";
import type { Option } from "./SearchBar.types";
import { SearchForContent } from "./SearchForContent";

interface OptionContentProps {
  option: Option;
  position: number;
  editorial: boolean;
}

export function OptionContent({ option, position, editorial }: OptionContentProps) {
  const t = useT();
  switch (option.kind) {
    case "book":
      return <BookOptionContent option={option} position={position} editorial={editorial} />;
    case "author":
    case "genre":
      return (
        <>
          <span className="text-xs tracking-wider text-ink-muted uppercase">
            {option.kind === "author" ? t("search.author") : t("search.genre")}
          </span>
          <span className="truncate text-ink">{option.label}</span>
        </>
      );
    case "search":
      return <SearchForContent query={option.label} />;
    case "example":
      return <ExampleOptionContent label={option.label} lang={option.lang} />;
    case "recent":
    case "popular":
      return <HistoryOptionContent kind={option.kind} label={option.label} />;
  }
}
