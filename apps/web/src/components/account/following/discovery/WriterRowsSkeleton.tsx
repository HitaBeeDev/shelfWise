export function WriterRowsSkeleton() {
  return (
    <ul aria-hidden className="grid border-t border-ink">
      {Array.from({ length: 3 }, (_, i) => (
        <li key={i} className="flex items-center gap-4 border-b border-line py-3">
          <span className="aspect-[4/5] w-14 bg-ink/8" />
          <span className="grid flex-1 gap-2">
            <span className="h-5 w-48 bg-ink/8" />
            <span className="h-3 w-32 bg-ink/8" />
          </span>
        </li>
      ))}
    </ul>
  );
}
