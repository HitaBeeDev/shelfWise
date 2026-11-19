"use client";

import { useDismissals } from "@/components/shop/personal/use-dismissals";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

/** Settings → Hidden suggestions (CHECKLIST 25.2): how many, and bring them all back. */
export function HiddenSuggestions() {
  const { count, clear } = useDismissals();
  const toast = useToast();
  if (count === null) return <p className="text-sm text-ink-muted">Loading…</p>;
  return (
    <div className="grid content-start gap-3">
      <p className="text-sm text-ink" aria-live="polite">
        {count === 0
          ? "You haven't hidden any suggestions."
          : `${count} ${count === 1 ? "book is" : "books are"} marked “Not interested”.`}
      </p>
      {count > 0 && (
        <Button
          variant="secondary"
          className="justify-self-start"
          loading={clear.isPending}
          onClick={() =>
            clear.mutate(undefined, {
              onSuccess: () => toast({ title: "Suggestions are back", variant: "success" }),
            })
          }
        >
          Show them again
        </Button>
      )}
    </div>
  );
}
