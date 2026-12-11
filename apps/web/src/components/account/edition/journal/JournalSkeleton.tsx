export function JournalSkeleton() {
  return (
    <ul aria-hidden className="grid">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex gap-4 border-b border-line py-3">
          <span className="h-4 w-12 bg-surface-sunken" />
          <span className="h-4 flex-1 bg-surface-sunken" />
        </li>
      ))}
    </ul>
  );
}
