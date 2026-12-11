import { cn } from "@/lib/utils";

import type { ComboboxOption } from "./combobox.types";

interface ComboboxListProps {
  listId: string;
  options: ComboboxOption[];
  activeIndex: number;
  shown: boolean;
  emptyText: string;
  loading: boolean;
  onPick: (option: ComboboxOption) => void;
  onHover: (index: number) => void;
}

export function ComboboxList(props: ComboboxListProps) {
  const { listId, options, activeIndex, onPick, onHover } = props;
  return (
    <ul
      id={listId}
      role="listbox"
      hidden={!props.shown}
      className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-sm border border-line bg-surface py-1 shadow-md"
    >
      {options.map((option, i) => (
        <li
          key={option.id}
          id={`${listId}-${i}`}
          role="option"
          aria-selected={i === activeIndex}
          aria-label={option.text}
          // mousedown, not click: runs before the input's blur closes the list.
          onMouseDown={(e) => {
            e.preventDefault();
            onPick(option);
          }}
          onMouseEnter={() => onHover(i)}
          className={cn(
            "grid cursor-pointer gap-0.5 px-3 py-2 text-sm text-ink",
            i === activeIndex && "bg-surface-sunken",
          )}
        >
          {option.label}
          {option.hint && <span className="text-xs text-ink-muted">{option.hint}</span>}
        </li>
      ))}
      {options.length === 0 && (
        <li role="presentation" className="px-3 py-2 text-sm text-ink-muted">
          {props.loading ? "Searching…" : props.emptyText}
        </li>
      )}
    </ul>
  );
}
