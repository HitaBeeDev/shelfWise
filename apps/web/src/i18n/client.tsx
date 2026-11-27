"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type ComponentProps,
  createContext,
  type ReactElement,
  type ReactNode,
  use,
  useEffect,
  useMemo,
} from "react";

import { DEFAULT_LOCALE, type Locale, localizeHref, PAGE_TRANSITION, stripLocale } from "./config";
import { localizeMessage } from "./errors";
import { formatters } from "./format";
import {
  hasMessage,
  type MessageKey,
  type RichTags,
  richText,
  translate,
  type Vars,
} from "./messages";
import { localizeSearchText } from "./search-text";

const LocaleContext = createContext<Locale | null>(null);

/**
 * The page's language, from the URL (`[lang]` layout). Both dictionaries ship in the
 * client bundle (small, cached once), so no page carries its strings in its payload and
 * cached server output stays shared between the languages.
 */
export function LocaleProvider({ lang, children }: { lang: Locale; children: ReactNode }) {
  // <html lang> is rendered once for the whole app; keep it in step for screen readers.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return (
    <LocaleContext value={lang}>
      {/* Marks the page's language for screen readers and search engines from the first HTML. */}
      <div lang={lang} className="contents">
        {children}
      </div>
    </LocaleContext>
  );
}

/**
 * The current language: "en" or "de". Outside the `[lang]` layout (the toasts and other
 * app-wide providers above it) it's read from the URL, the same source the layout uses.
 */
export function useLang(): Locale {
  const fromLayout = use(LocaleContext);
  const pathname = usePathname();
  if (fromLayout) return fromLayout;
  return /^\/de(?:\/|$)/.test(pathname ?? "") ? "de" : DEFAULT_LOCALE;
}

/** `t("nav.books")`, `t("cart.items", { count: 3 })`. */
export function useT() {
  const lang = useLang();
  return useMemo(
    () =>
      (key: MessageKey, vars?: Vars): string =>
        translate(lang, key, vars),
    [lang],
  );
}

/**
 * A translated string inside server components: `<T k="home.hero.title" />`. It renders
 * on the client side of the boundary, so a cached server component stays the same for
 * both languages and the words follow the page's language.
 */
export function T({ k, vars }: { k: MessageKey; vars?: Vars }) {
  const t = useT();
  return <>{t(k, vars)}</>;
}

/**
 * A translated string with markup: `rich("book.notify.signIn", { link: <Link href=… /> })`
 * turns "<link>Sign in</link> and we'll…" into the element with "Sign in" inside.
 */
export function useRich() {
  const lang = useLang();
  return useMemo(
    () =>
      (key: MessageKey, tags: RichTags, vars?: Vars): ReactNode =>
        richText(translate(lang, key, vars), tags),
    [lang],
  );
}

/**
 * `useRich` for server components: `<RichT k="…" tags={{ link: <Link href="/x" /> }} />`.
 * Tags are elements (not functions), so they cross the server/client boundary.
 */
export function RichT({
  k,
  tags,
  vars,
}: {
  k: MessageKey;
  tags: Record<string, ReactElement>;
  vars?: Vars;
}) {
  return <>{useRich()(k, tags, vars)}</>;
}

/**
 * Long-form content written out once per language (legal pages): both versions are
 * rendered on the server, the page's language picks one.
 */
export function ByLang({ en, de }: { en: ReactNode; de: ReactNode }) {
  return <>{useLang() === "de" ? de : en}</>;
}

/** Dates in the page's language: `format.date(iso)`, `format.dateTime(iso)`, … */
export function useFormat() {
  const lang = useLang();
  return useMemo(() => formatters(lang), [lang]);
}

/**
 * Messages that arrive in English (the API's errors, the shared form validation) in the
 * page's language, when the dictionary knows them; otherwise unchanged.
 */
export function useLocalizeMessage() {
  const lang = useLang();
  return useMemo(() => (message: string) => localizeMessage(lang, message), [lang]);
}

/** Search chips and match reasons (English from the API) in the page's language. */
export function useSearchText() {
  const lang = useLang();
  return useMemo(() => (text: string) => localizeSearchText(lang, text), [lang]);
}

/** `useSearchText` for server components. */
export function SearchText({ text }: { text: string }) {
  return <>{useSearchText()(text)}</>;
}

/** Turns a path into this language's path: "/books" → "/de/books" on German pages. */
export function useLocalizeHref() {
  const lang = useLang();
  return useMemo(() => (href: string) => localizeHref(href, lang), [lang]);
}

/**
 * The current path without its language prefix ("/de/books" → "/books"), so shop code
 * can compare paths and build "come back here" links the same way in both languages;
 * `Link` and `useLocalizedRouter` add the prefix back.
 */
export function useShopPathname(): string {
  return stripLocale(usePathname());
}

/** `router.push` / `router.replace` that stay in the current language. */
export function useLocalizedRouter() {
  const router = useRouter();
  const localize = useLocalizeHref();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) =>
        router.push(localize(href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(localize(href), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) =>
        router.prefetch(localize(href), options),
    }),
    [router, localize],
  );
}

/**
 * `next/link` that keeps the reader in their language: on German pages "/books" goes to
 * "/de/books". Same props as next/link; external and unlocalized hrefs pass through.
 * Tagged as a page navigation, so the shop layout's page transition plays (and nothing
 * else, like a streamed section or a refresh, does).
 */
export function Link({
  href,
  transitionTypes = [PAGE_TRANSITION],
  ...props
}: ComponentProps<typeof NextLink>) {
  const lang = useLang();
  const localized =
    typeof href === "string"
      ? localizeHref(href, lang)
      : { ...href, pathname: href.pathname ? localizeHref(href.pathname, lang) : href.pathname };
  return <NextLink href={localized} transitionTypes={transitionTypes} {...props} />;
}

/**
 * A genre's name in the page's language: the dictionary's `genre.<slug>` when the shop
 * knows it, otherwise the name from the catalog.
 */
export function useGenreName() {
  const lang = useLang();
  return useMemo(
    () => (slug: string, fallback: string) => {
      const key = `genre.${slug}`;
      return hasMessage(key) ? translate(lang, key) : fallback;
    },
    [lang],
  );
}

/** `<GenreName slug="mystery" name="Mystery & Crime" />` for server components. */
export function GenreName({ slug, name }: { slug: string; name: string }) {
  return <>{useGenreName()(slug, name)}</>;
}

/** A landmark or element whose accessible name is translated (server components). */
export function Landmark({
  as: Tag = "nav",
  labelKey,
  ...props
}: { as?: "nav" | "aside" | "section"; labelKey: MessageKey } & Omit<
  ComponentProps<"nav">,
  "aria-label"
>) {
  const t = useT();
  return <Tag aria-label={t(labelKey)} {...props} />;
}
