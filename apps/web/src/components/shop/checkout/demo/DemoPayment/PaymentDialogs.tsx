"use client";

import { digitsOnly } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";

import { RedirectProviderDialog } from "../DemoProviderDialogs/RedirectProviderDialog";
import { ThreeDSecureDialog } from "../DemoProviderDialogs/ThreeDSecureDialog";
import { WalletSheetDialog } from "../DemoProviderDialogs/WalletSheetDialog";
import { cardBrandLabel } from "./card-label";
import type { useDemoPayment } from "./use-demo-payment";

interface PaymentDialogsProps {
  payment: ReturnType<typeof useDemoPayment>;
  amountCents: number;
  email: string;
}

export function PaymentDialogs({ payment, amountCents, email }: PaymentDialogsProps) {
  const t = useT();
  const { method, challenge, send, setDialog } = payment;
  return (
    <>
      <ThreeDSecureDialog
        open={challenge !== null}
        amountCents={amountCents}
        cardLabel={`${cardBrandLabel(t, payment.card.number)} •••• ${digitsOnly(payment.card.number).slice(-4)}`}
        onAnswer={(answer) => {
          payment.setChallenge(null);
          if (answer && challenge?.method === "card")
            void send({ ...challenge, threeDSecure: answer });
        }}
      />
      {(method === "paypal" || method === "klarna") && (
        <RedirectProviderDialog
          open={payment.dialog === "provider"}
          provider={method}
          amountCents={amountCents}
          email={email}
          onAnswer={(answer) => {
            setDialog(null);
            if (!answer) return;
            void send(
              method === "klarna"
                ? { method, approval: answer.approval, plan: answer.plan ?? "pay_later" }
                : { method, approval: answer.approval },
            );
          }}
        />
      )}
      {(method === "apple_pay" || method === "google_pay") && (
        <WalletSheetDialog
          open={payment.dialog === "wallet"}
          wallet={method}
          amountCents={amountCents}
          onAnswer={(approval) => {
            setDialog(null);
            if (approval) void send({ method, approval });
          }}
        />
      )}
    </>
  );
}
