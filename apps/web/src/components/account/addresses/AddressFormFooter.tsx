import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { useT } from "@/i18n/client/use-t";

interface AddressFormFooterProps {
  formId: string;
  saving: boolean;
  onCancel: () => void;
}

export function AddressFormFooter({ formId, saving, onCancel }: AddressFormFooterProps) {
  const t = useT();
  return (
    <>
      <button type="button" onClick={onCancel} className={squareButton("quiet")}>
        {t("common.cancel")}
      </button>
      <button
        type="submit"
        form={formId}
        disabled={saving}
        aria-busy={saving || undefined}
        className={squareButton("ink")}
      >
        {saving ? (
          t("addresses.saving")
        ) : (
          <>
            {t("addresses.save")}
            <span aria-hidden>→</span>
          </>
        )}
      </button>
    </>
  );
}
