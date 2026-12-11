"use client";

import { type Me } from "@shelfwise/shared";
import { useState } from "react";

import { squareButton } from "@/components/account/wishlist/WishlistDialog/square-button";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { SettingsLine } from "../SettingsSection/SettingsLine";
import { Confirmed } from "./Confirmed";
import { PasswordDialog } from "./PasswordDialog";
import { useFlash } from "./use-flash";

/**
 * Nothing can be disconnected here, so no row can take away the last way in.
 */
export function SignIn({ me }: { me: Me }) {
  const t = useT();
  const [dialog, setDialog] = useState({ open: false, key: 0 });
  const done = useFlash();
  const [doneKey, setDoneKey] = useState<"settings.passwordChanged" | "settings.passwordSet">(
    "settings.passwordChanged",
  );

  return (
    <>
      {/* First, so the last line's rule stays off (:last-child). */}
      <PasswordDialog
        key={dialog.key}
        me={me}
        open={dialog.open}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
        onDone={() => {
          setDoneKey(me.hasPassword ? "settings.passwordChanged" : "settings.passwordSet");
          setDialog((d) => ({ ...d, open: false }));
          done.flash();
        }}
      />
      <SettingsLine
        label={t("settings.password")}
        action={
          <button
            type="button"
            onClick={() => setDialog((d) => ({ open: true, key: d.key + 1 }))}
            className={cn(squareButton("outline"), "h-9 px-3")}
          >
            {t(me.hasPassword ? "settings.changePassword" : "settings.setPassword")}
          </button>
        }
      >
        <p className="flex flex-wrap items-center gap-x-3">
          {done.on ? (
            <Confirmed>{t(doneKey)}</Confirmed>
          ) : me.hasPassword ? (
            t("settings.passwordIsSet")
          ) : (
            <span className="text-ink-muted">{t("settings.googleOnly")}</span>
          )}
        </p>
      </SettingsLine>
      <SettingsLine label="Google">
        {me.googleLinked ? (
          <div className="grid gap-1">
            <Confirmed>{t("settings.googleConnected")}</Confirmed>
            <p className="text-sm text-ink-muted">{t("settings.googleLinked")}</p>
          </div>
        ) : (
          <div className="grid gap-2">
            <p className="text-sm text-ink-muted">{t("settings.googleConnect")}</p>
            {me.emailVerified ? (
              <div className="max-w-xs">
                <GoogleButton label={t("settings.connectGoogle")} />
              </div>
            ) : (
              <p className="text-sm text-warning">{t("settings.confirmFirst")}</p>
            )}
          </div>
        )}
      </SettingsLine>
    </>
  );
}
