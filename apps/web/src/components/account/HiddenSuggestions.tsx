"use client";

import { useDismissals } from "@/components/shop/personal/use-dismissals";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";

/** Settings → Hidden suggestions (CHECKLIST 25.2): how many, and bring them all back. */
export function HiddenSuggestions() {
  const { count, clear } = useDismissals();
  const toast = useToast();
  const t = useT();
  if (count === null) return <p className="text-sm text-ink-muted">{t("common.loading")}</p>;
  return (
    <div className="grid content-start gap-3">
      <p className="text-sm text-ink" aria-live="polite">
        {count === 0 ? t("hidden.none") : t(count === 1 ? "hidden.one" : "hidden.other", { count })}
      </p>
      {count > 0 && (
        <Button
          variant="secondary"
          className="justify-self-start"
          loading={clear.isPending}
          onClick={() =>
            clear.mutate(undefined, {
              onSuccess: () => toast({ title: t("hidden.back"), variant: "success" }),
            })
          }
        >
          {t("hidden.show")}
        </Button>
      )}
    </div>
  );
}
