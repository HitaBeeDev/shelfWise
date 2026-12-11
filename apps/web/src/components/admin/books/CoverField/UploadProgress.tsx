export function UploadProgress({ name, progress }: { name: string; progress: number }) {
  return (
    <div className="grid w-full max-w-xs gap-2" aria-live="polite">
      <p className="truncate text-sm text-ink">Uploading {name}…</p>
      <div
        role="progressbar"
        aria-label="Upload progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        className="h-1.5 overflow-hidden rounded-full bg-surface-sunken"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}
