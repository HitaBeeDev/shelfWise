interface ChoiceOptionProps {
  name: string;
  checked: boolean;
  label: string;
  hint: string;
  onChoose: () => void;
}

export function ChoiceOption({ name, checked, label, hint, onChoose }: ChoiceOptionProps) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-sm px-2 py-1.5 text-sm hover:bg-surface-sunken has-focus-visible:outline-2 has-focus-visible:outline-ring">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChoose}
        className="mt-0.5 size-3.5 accent-accent"
      />
      <span className="grid">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-xs text-ink-muted">{hint}</span>
      </span>
    </label>
  );
}
