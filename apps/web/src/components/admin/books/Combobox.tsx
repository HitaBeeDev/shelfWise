"use client";

import { useId } from "react";

import { Input } from "@/components/ui/Input";

import type { ComboboxProps } from "./combobox/combobox.types";
import { ComboboxList } from "./combobox/ComboboxList";
import { useCombobox } from "./combobox/use-combobox";

/**
 * Search box with a suggestion list (WAI-ARIA combobox, list autocomplete). The caller owns
 * the query text and the options.
 */
export function Combobox({
  id: idProp,
  value,
  onValueChange,
  options,
  onSelect,
  loading = false,
  placeholder,
  emptyText = "No matches.",
  invalid,
  describedBy,
}: ComboboxProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const listId = `${id}-list`;
  const box = useCombobox(value, options, onSelect);

  return (
    <div className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={box.showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          box.showList && options[box.activeIndex] ? `${listId}-${box.activeIndex}` : undefined
        }
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => {
          onValueChange(e.target.value);
          box.setOpen(true);
          box.setActive(0);
        }}
        onFocus={() => box.setOpen(true)}
        onBlur={() => box.setOpen(false)}
        onKeyDown={box.onKeyDown}
      />
      <ComboboxList
        listId={listId}
        options={options}
        activeIndex={box.activeIndex}
        shown={box.showList}
        emptyText={emptyText}
        loading={loading}
        onPick={box.pick}
        onHover={box.setActive}
      />
    </div>
  );
}
