import { EditionNav } from "@/components/account/edition/nav/EditionNav";
import { T } from "@/i18n/client/T";
import type { MessageKey } from "@/i18n/messages/messages.types";

export function SettingsMasthead({ title, intro }: { title: MessageKey; intro: MessageKey }) {
  return (
    <>
      <header className="grid gap-1.5 pt-6 pb-5 md:pt-8">
        <p className="text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
          <T k="wishPage.kicker" />
          <span aria-hidden className="px-1.5 font-normal">
            /
          </span>
          <T k="edition.nav.settings" />
        </p>
        <h1 className="text-[clamp(2.25rem,1.9rem+1vw,2.625rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
          <T k={title} />
          <span className="text-vermilion">.</span>
        </h1>
        <p className="text-ink-muted">
          <T k={intro} />
        </p>
      </header>
      <EditionNav />
    </>
  );
}
