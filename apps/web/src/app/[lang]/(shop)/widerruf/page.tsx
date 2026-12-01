import type { Metadata } from "next";

import { LegalToc } from "@/components/legal/LegalToc";
import { WithdrawalNote } from "@/components/shop/WithdrawalNote";
import { readImpressum } from "@/content/impressum";
import { RETURN_POSTAGE, returnCostSentence, WITHDRAWAL_DAYS } from "@/content/withdrawal";
import { Link, RichT, T } from "@/i18n/client";
import { getLang, getServerT, publicPageMetadata } from "@/i18n/server";
import { routes } from "@/lib/routes";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/widerruf">): Promise<Metadata> {
  const t = await getServerT(params);
  return publicPageMetadata("/widerruf", await getLang(params), {
    title: "Widerrufsbelehrung",
    description: t("withdrawalPage.description", { days: WITHDRAWAL_DAYS }),
  });
}

const days = { days: WITHDRAWAL_DAYS };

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
    <article className="mx-auto grid w-full max-w-prose gap-10 px-4 py-14 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="withdrawalPage.title" />{" "}
          <span lang="de" className="text-ink-muted">
            <T k="withdrawalPage.titleTerm" />
          </span>
        </h1>
        <p className="text-lg text-ink-muted">
          <WithdrawalNote />
        </p>
      </header>

      <WithdrawalToc />

      <section aria-labelledby="summary" className="grid gap-3">
        <h2 id="summary" className="scroll-mt-24 font-serif text-2xl">
          <T k="withdrawalPage.short" />
        </h2>
        <ul className="grid list-disc gap-2 pl-5">
          <li>
            <T k="withdrawalPage.s1" vars={days} />
          </li>
          <li>
            <T k="withdrawalPage.s2" vars={days} />
          </li>
          <li>
            <T k="withdrawalPage.s3" vars={days} />
            <T
              k={RETURN_POSTAGE === "customer" ? "withdrawalPage.youPay" : "withdrawalPage.wePay"}
            />
          </li>
          <li>
            <T k="withdrawalPage.s4" vars={days} />
          </li>
        </ul>
        <p className="text-sm text-ink-muted">
          <T k="withdrawalPage.binding" />
        </p>
        <p className="rounded-sm bg-warning-soft px-3 py-2 text-sm">
          <RichT k="withdrawalPage.demo" tags={{ b: <strong /> }} />
        </p>
      </section>

      <section lang="de" aria-labelledby="belehrung" className="grid gap-4">
        <h2 id="belehrung" className="scroll-mt-24 font-serif text-2xl">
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
        <RichT
          k="withdrawalPage.who"
          tags={{
            impressum: (
              <Link
                href={routes.impressum()}
                className="text-accent underline underline-offset-4"
              />
            ),
            prices: (
              <Link href={routes.prices()} className="text-accent underline underline-offset-4" />
            ),
          }}
        />
      </p>
    </article>
  );
}

/** The withdrawal page's contents: the short version, the legal text, the model form. */
function WithdrawalToc() {
  return (
    <LegalToc
      items={[
        { id: "summary", title: <T k="withdrawalPage.short" /> },
        { id: "belehrung", title: "Widerrufsbelehrung" },
        { id: "formular", title: "Muster-Widerrufsformular" },
      ]}
    />
  );
}
