import { T } from "@/i18n/client/T";

export function ClubKicker() {
  return (
    <div className="flex items-center gap-4 text-sm">
      <p data-scroll="fade" className="flex shrink-0 items-baseline gap-3">
        <span className="font-editorial text-base italic">Nº 03</span>
        <span aria-hidden>—</span>
        <span className="font-black tracking-[-0.01em] uppercase">
          <T k="home.club.kicker" />
        </span>
      </p>
      <span aria-hidden data-scroll="rule" className="h-0.5 flex-1 bg-ink" />
    </div>
  );
}
