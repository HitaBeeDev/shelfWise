import { pad2 } from "../edition-data";

export function DiscoveryCounter({
  index,
  total,
  turned,
}: {
  index: number;
  total: number;
  turned: boolean;
}) {
  return (
    <span aria-hidden className="text-sm font-semibold tabular-nums">
      <span className="inline-block overflow-hidden align-bottom">
        <span key={index} data-ed-roll={turned ? "" : undefined} className="inline-block">
          {pad2(index + 1)}
        </span>
      </span>
      <span className="opacity-60">&nbsp;/ {pad2(total)}</span>
    </span>
  );
}
