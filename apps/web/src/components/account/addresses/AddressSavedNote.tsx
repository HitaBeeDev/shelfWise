import { useT } from "@/i18n/client/use-t";

export function AddressSavedNote() {
  const t = useT();
  return (
    <p data-st-note="" className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
        <path
          d="M3 8.5l3 3 7-7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
        />
      </svg>
      {t("addresses.savedNote")}
    </p>
  );
}
