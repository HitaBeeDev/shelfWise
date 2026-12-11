export function HistoryOptionContent({
  kind,
  label,
}: {
  kind: "recent" | "popular";
  label: string;
}) {
  return (
    <>
      <svg aria-hidden viewBox="0 0 20 20" className="size-3.5 shrink-0 self-center text-ink-muted">
        {kind === "recent" ? (
          <>
            <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M10 6v4l2.5 2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d="M3 14l5-5 3 3 6-6M12 6h5v5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span className="truncate text-ink">{label}</span>
    </>
  );
}
