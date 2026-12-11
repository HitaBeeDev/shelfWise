"use client";

import { Wordmark } from "../nav/Wordmark";
import { FooterBase } from "./FooterBase";
import { FooterClosing } from "./FooterClosing";
import { FooterLinks } from "./FooterLinks";

/**
 * A dark island: tokens flip inside. Only the home page animates it in (HomeMotion);
 * everywhere else it is simply there.
 */
export function SiteFooter() {
  return (
    <footer data-theme="dark" className="mt-auto border-t border-ink/10 bg-paper text-ink">
      <div className="mx-auto grid w-full max-w-shell gap-y-10 px-6 pt-12 pb-6 md:px-12 lg:pt-14 xl:px-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-x-[clamp(2rem,5vw,5rem)]">
          <FooterClosing />
          <FooterLinks />
        </div>
        <div className="grid gap-6">
          <span aria-hidden data-scroll="rule" className="h-px bg-ink/20" />
          <div className="[container-type:inline-size]">
            {/* The letters' line box is half again their height (the masks' room plus
                the fonts' ascent): the negative margins give that back, so the signature
                sits close to the rules around it. In em, so it scales with the mark. */}
            <Wordmark reveal className="-mt-[0.36em] -mb-[0.4em] text-[23cqw] text-ink" />
          </div>
        </div>
        <FooterBase />
      </div>
    </footer>
  );
}
