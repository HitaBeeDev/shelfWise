"use client";

import { cn } from "@/lib/utils";

import { OptionContent } from "./OptionContent";
import type { Option } from "./SearchBar.types";

interface SuggestionOptionProps {
  option: Option;
  position: number;
  listId: string;
  selected: boolean;
  editorial: boolean;
  onPick: (option: Option) => void;
  onHover: (position: number) => void;
}

export function SuggestionOption(props: SuggestionOptionProps) {
  const { option, position, listId, selected, editorial, onPick, onHover } = props;
  return (
    <li
      id={`${listId}-${option.id}`}
      role="option"
      aria-selected={selected}
      // mousedown, not click: runs before the input's blur closes the list.
      onMouseDown={(e) => {
        e.preventDefault();
        onPick(option);
      }}
      onMouseEnter={() => onHover(position)}
      style={editorial ? { transitionDelay: `${Math.min(position, 6) * 22 + 60}ms` } : undefined}
      className={cn(
        "flex cursor-pointer items-baseline gap-2 px-3 py-2 text-sm aria-selected:bg-surface-sunken",
        option.kind === "book" && "items-center gap-3 py-1.5",
        editorial && [
          "relative transition-[opacity,translate,background-color] duration-(--motion-fast) ease-page aria-selected:bg-lime aria-selected:delay-0! starting:translate-y-1.5 starting:opacity-0",
          "before:absolute before:inset-y-0 before:left-0 before:w-1 before:origin-top before:scale-y-0 before:bg-vermilion before:transition-transform before:duration-(--motion-fast) before:ease-page aria-selected:before:scale-y-100",
        ],
        editorial && option.kind === "book" && "gap-3 border-b border-line py-2 last:border-0",
        option.kind === "search" && "mt-1 border-t border-line pt-2.5 text-accent",
      )}
    >
      <OptionContent option={option} position={position} editorial={editorial} />
    </li>
  );
}
