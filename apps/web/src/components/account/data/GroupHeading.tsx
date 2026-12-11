export function GroupHeading({ id, title, hint }: { id: string; title: string; hint: string }) {
  return (
    <div className="grid gap-1 border-b border-ink pb-3">
      <h2 id={id} className="text-base font-medium">
        {title}
      </h2>
      <p className="text-sm text-ink-muted">{hint}</p>
    </div>
  );
}
