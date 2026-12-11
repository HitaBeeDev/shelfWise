import { Button } from "@/components/ui/Button";

export function DropPrompt({
  compact,
  hintId,
  onChoose,
}: {
  compact: boolean;
  hintId: string;
  onChoose: () => void;
}) {
  return (
    <>
      {!compact && (
        <svg aria-hidden viewBox="0 0 24 24" className="size-8 text-ink-muted">
          <path
            d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <p className="text-sm text-ink">
        <Button type="button" variant="link" onClick={onChoose} aria-describedby={hintId}>
          {compact ? "Replace the image" : "Choose an image"}
        </Button>{" "}
        <span className="text-ink-muted">or drop it here</span>
      </p>
      <p id={hintId} className="text-xs text-ink-muted">
        JPG, PNG or WEBP, up to 5 MB. Portrait (2:3) looks best.
      </p>
    </>
  );
}
