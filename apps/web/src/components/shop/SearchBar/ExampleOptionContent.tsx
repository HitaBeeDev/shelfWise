export function ExampleOptionContent({ label, lang }: { label: string; lang: string }) {
  return (
    <>
      <svg aria-hidden viewBox="0 0 20 20" className="size-3.5 shrink-0 self-center text-ink-muted">
        <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M13 13l3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span lang={lang} className="truncate text-ink">
        {label}
      </span>
    </>
  );
}
