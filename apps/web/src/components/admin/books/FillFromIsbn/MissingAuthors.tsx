import { Button } from "@/components/ui/Button";

interface MissingAuthorsProps {
  names: string[];
  creating: string | null;
  busy: boolean;
  onCreate: (name: string) => void;
}

export function MissingAuthors({ names, creating, busy, onCreate }: MissingAuthorsProps) {
  if (names.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-ink-muted">Not in the shop yet:</span>
      {names.map((name) => (
        <Button
          key={name}
          type="button"
          variant="secondary"
          size="sm"
          loading={creating === name}
          disabled={busy}
          onClick={() => onCreate(name)}
        >
          Create “{name}”
        </Button>
      ))}
    </div>
  );
}
