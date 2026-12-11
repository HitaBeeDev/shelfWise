"use client";

import { deleteAccountInputSchema } from "@shelfwise/shared";

import { SQUARE_FIELDS } from "@/components/account/settings/fields";
import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { WishlistDialog } from "@/components/account/wishlist/WishlistDialog/WishlistDialog";
import { Form } from "@/components/form/Form";
import { FormField } from "@/components/form/FormField/FormField";
import { FormRootError } from "@/components/form/FormRootError";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { useZodForm } from "@/lib/forms/use-zod-form";
import { cn } from "@/lib/utils";

export function DeleteDialog({
  formId,
  open,
  onClose,
  onDeleted,
}: {
  formId: string;
  open: boolean;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const t = useT();
  const form = useZodForm(deleteAccountInputSchema, {
    defaultValues: { confirm: "" as "DELETE" },
  });
  const { isSubmitting } = form.formState;
  const consequences = [
    ["settings.delete.deletedLabel", "settings.delete.deleted"],
    ["settings.delete.ordersLabel", "settings.delete.orders"],
    ["settings.delete.keptLabel", "settings.delete.kept"],
  ] as const;

  return (
    <WishlistDialog
      open={open}
      onClose={onClose}
      heading="plain"
      size="form"
      title={t("settings.deleteTitle")}
      description={t("settings.deleteUndo")}
      footer={
        <>
          <button
            type="button"
            data-autofocus=""
            onClick={onClose}
            className={squareButton("quiet")}
          >
            {t("settings.keep")}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            aria-busy={isSubmitting || undefined}
            className={cn(
              squareButton(),
              "border-danger text-danger hover:bg-danger hover:text-paper",
            )}
          >
            {isSubmitting ? t("settings.deleting") : t("settings.deleteForever")}
          </button>
        </>
      }
    >
      <dl className="grid gap-2.5 px-6 pt-5 text-sm">
        {consequences.map(([label, text]) => (
          <div key={label} className="grid gap-0.5 sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-medium">{t(label)}</dt>
            <dd className="text-ink-muted">{t(text)}</dd>
          </div>
        ))}
      </dl>
      <Form
        form={form}
        id={formId}
        onSubmit={async (values) => {
          await endpoint("account.delete", { body: values });
          await onDeleted();
        }}
        className={cn("grid gap-3 px-6 pt-4 pb-6", SQUARE_FIELDS)}
        aria-label={t("settings.deleteForm")}
      >
        <FormField name="confirm" label={t("settings.typeDelete")} required>
          {(field) => <Input autoComplete="off" spellCheck={false} {...field} />}
        </FormField>
        <FormRootError />
      </Form>
    </WishlistDialog>
  );
}
