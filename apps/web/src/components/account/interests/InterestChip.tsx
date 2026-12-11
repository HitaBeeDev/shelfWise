import { INTEREST_CHIP } from "./interest-chip-classes";

interface InterestChipProps {
  label: string;
  on: boolean;
  disabled: boolean;
  onToggle: () => void;
}

export function InterestChip({ label, on, disabled, onToggle }: InterestChipProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onToggle}
      className={INTEREST_CHIP}
    >
      {label}
    </button>
  );
}
