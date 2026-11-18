import type { Metadata } from "next";
import Link from "next/link";

import { readImpressum } from "@/content/impressum";
import {
  RETURN_POSTAGE,
  returnCostSentence,
  WITHDRAWAL_DAYS,
  withdrawalNote,
} from "@/content/withdrawal";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Widerrufsbelehrung",
  description: `Your ${WITHDRAWAL_DAYS}-day right of withdrawal, the withdrawal terms and the model withdrawal form.`,
};

/**
 * Widerrufsbelehrung + Muster-Widerrufsformular (CHECKLIST 25.1 / 25.9). The German text
 * is the statutory model (Anlage 1 and 2 zu Art. 246a EGBGB), variant for goods delivered
 * together; using it unchanged is what makes it legally safe, so only the bracketed parts
 * are filled in: the operator from the Impressum settings, and who pays return postage
 * (content/withdrawal). An English summary comes first; the German text is binding.
 */
export default function WithdrawalPage() {
  const impressum = readImpressum();
  const operator = impressum.ok ? impressum.details : null;

  const addressee = operator ? (
    <>
      {operator.name}, {operator.street}, {operator.postalCity}, Deutschland, E-Mail:{" "}
      <a href={`mailto:${operator.email}`} className="text-accent underline underline-offset-4">
        {operator.email}
      </a>
    </>
  ) : (
    <span className="rounded-xs bg-warning-soft px-1 text-warning">
      [Name, Anschrift und E-Mail aus dem Impressum: noch nicht eingerichtet]
    </span>
  );

  return (
    <article className="mx-auto grid w-full max-w-2xl gap-10 px-4 py-14 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          Right of withdrawal{" "}
          <span lang="de" className="text-ink-muted">
            (Widerrufsrecht)
          </span>
        </h1>
        <p className="text-lg text-ink-muted">{withdrawalNote()}</p>
      </header>

      <section aria-labelledby="summary" className="grid gap-3">
        <h2 id="summary" className="font-serif text-2xl">
          In short
        </h2>
        <ul className="grid list-disc gap-2 pl-5">
          <li>
            If you buy as a consumer, you can cancel your order within {WITHDRAWAL_DAYS} days of
            receiving the books, without giving a reason.
          </li>
          <li>
            Tell us clearly, for example by email or letter. You can use the form below, but you
            don&apos;t have to. Sending it before the {WITHDRAWAL_DAYS} days are over is enough.
          </li>
          <li>
            Send the books back within {WITHDRAWAL_DAYS} days of telling us.{" "}
            {RETURN_POSTAGE === "customer"
              ? "You pay the postage for sending them back."
              : "We pay the postage for sending them back."}
          </li>
          <li>
            We refund everything you paid, standard shipping included (not the extra for express),
            within {WITHDRAWAL_DAYS} days, to the card you paid with. We may wait until the books
            are back or you show us you sent them.
          </li>
        </ul>
        <p className="text-sm text-ink-muted">The German text below is the legally binding one.</p>
        <p className="rounded-sm bg-warning-soft px-3 py-2 text-sm">
          <strong>Demo shop:</strong> nothing is actually sold or shipped, so there is nothing to
          withdraw from. The terms are here as a real shop would show them.
        </p>
      </section>

      <section lang="de" aria-labelledby="belehrung" className="grid gap-4">
        <h2 id="belehrung" className="font-serif text-2xl">
          Widerrufsbelehrung
        </h2>
        <h3 className="font-serif text-xl">Widerrufsrecht</h3>
        <p>
          Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu
          widerrufen.
        </p>
        <p>
          Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag, an dem Sie oder ein von Ihnen
          benannter Dritter, der nicht der Beförderer ist, die Waren in Besitz genommen haben bzw.
          hat.
        </p>
        <p>
          Um Ihr Widerrufsrecht auszuüben, müssen Sie uns ({addressee}) mittels einer eindeutigen
          Erklärung (z. B. ein mit der Post versandter Brief oder E-Mail) über Ihren Entschluss,
          diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte
          Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.
        </p>
        <p>
          Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung
          des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.
        </p>

        <h3 className="font-serif text-xl">Folgen des Widerrufs</h3>
        <p>
          Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen
          erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die
          sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene,
          günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn
          Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags
          bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das
          Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde
          ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser
          Rückzahlung Entgelte berechnet.
        </p>
        <p>
          Wir können die Rückzahlung verweigern, bis wir die Waren wieder zurückerhalten haben oder
          bis Sie den Nachweis erbracht haben, dass Sie die Waren zurückgesandt haben, je nachdem,
          welches der frühere Zeitpunkt ist.
        </p>
        <p>
          Sie haben die Waren unverzüglich und in jedem Fall spätestens binnen vierzehn Tagen ab dem
          Tag, an dem Sie uns über den Widerruf dieses Vertrags unterrichten, an uns zurückzusenden
          oder zu übergeben. Die Frist ist gewahrt, wenn Sie die Waren vor Ablauf der Frist von
          vierzehn Tagen absenden.
        </p>
        <p>{returnCostSentence()}</p>
        <p>
          Sie müssen für einen etwaigen Wertverlust der Waren nur aufkommen, wenn dieser Wertverlust
          auf einen zur Prüfung der Beschaffenheit, Eigenschaften und Funktionsweise der Waren nicht
          notwendigen Umgang mit ihnen zurückzuführen ist.
        </p>
      </section>

      <section
        lang="de"
        id="formular"
        aria-labelledby="formular-heading"
        className="grid scroll-mt-24 gap-3 rounded-md border border-line bg-surface p-5"
      >
        <h2 id="formular-heading" className="font-serif text-2xl">
          Muster-Widerrufsformular
        </h2>
        <p className="text-sm text-ink-muted">
          (Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und
          senden Sie es zurück.)
        </p>
        <ul className="grid gap-2 [&>li]:before:mr-2 [&>li]:before:content-['–']">
          <li>An {addressee}:</li>
          <li>
            Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den
            Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)
          </li>
          <li>Bestellt am (*)/erhalten am (*)</li>
          <li>Name des/der Verbraucher(s)</li>
          <li>Anschrift des/der Verbraucher(s)</li>
          <li>Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)</li>
          <li>Datum</li>
        </ul>
        <p className="text-sm text-ink-muted">(*) Unzutreffendes streichen.</p>
      </section>

      <p className="text-sm text-ink-muted">
        Who we are:{" "}
        <Link href={routes.impressum()} className="text-accent underline underline-offset-4">
          Impressum
        </Link>
        . Prices and shipping costs:{" "}
        <Link href={routes.prices()} className="text-accent underline underline-offset-4">
          Prices &amp; shipping
        </Link>
        .
      </p>
    </article>
  );
}
