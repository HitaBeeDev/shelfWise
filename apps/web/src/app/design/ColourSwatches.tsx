const SWATCHES = [
  ["paper", "bg-paper"],
  ["surface", "bg-surface"],
  ["sunken", "bg-surface-sunken"],
  ["ink", "bg-ink"],
  ["muted", "bg-ink-muted"],
  ["line", "bg-line-strong"],
  ["accent", "bg-accent"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["danger", "bg-danger"],
  ["star", "bg-star"],
] as const;

export function ColourSwatches() {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
      {SWATCHES.map(([name, bg]) => (
        <div key={name} className="grid gap-1.5">
          <div className={`h-14 rounded-sm border border-line ${bg}`} />
          <span className="text-xs text-ink-muted">{name}</span>
        </div>
      ))}
    </div>
  );
}
