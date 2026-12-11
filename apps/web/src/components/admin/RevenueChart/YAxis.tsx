import { axisLabel } from "./axis-label";

export function YAxis({ ticks, top }: { ticks: number[]; top: number }) {
  return (
    <div aria-hidden className="relative h-56 text-right text-xs text-ink-muted tabular-nums">
      {ticks.map((t) => (
        <span
          key={t}
          className="absolute right-0 block translate-y-1/2 leading-none"
          style={{ bottom: `${(t / top) * 100}%` }}
        >
          {axisLabel(t, top)}
        </span>
      ))}
      {/* Sizes the column to the widest label */}
      <span className="invisible block">{axisLabel(top, top)}</span>
    </div>
  );
}
