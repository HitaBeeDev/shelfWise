"use client";

import type { ProductSummary } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  use,
  useEffect,
  useRef,
  useState,
} from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { BookCover } from "@/components/shop/BookCover";
import { Arrow } from "@/components/shop/home/Arrow";
import type { Pick } from "@/components/shop/home/home-data";
import { reasonLabel } from "@/components/shop/personal/personal-labels";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Link, useGenreName, useLang, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { personalKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { pad2, personalPicks } from "./edition-data";
import { EditionLink, SectionLabel } from "./EditionParts";

/**
 * The panel's fields: periwinkle first (the edition's discovery colour), then the
 * home page's complementary page colours, each ≥7:1 with ink, so every word and control
 * stays AA through a change. In this order, never random.
 */
const FIELDS = ["#909dec", "#e8b04b", "#e58a68", "#a8b96a", "#ec9fb4", "#7cc4be"] as const;
export const DISCOVERY_FIELD = FIELDS[0];

/** How long a leaving book stays mounted (its exit is 120–140ms). */
const LEAVE_MS = 180;
/** A swipe this long (px) turns the page; shorter is a tap. */
const SWIPE = 40;

type State = "on" | "in" | "out" | "off";

interface Feature {
  book: ProductSummary;
  /** The staff's line, or why the API picked it for this reader. */
  line: string | null;
}

/**
 * ★ Something to discover: one real book at a time, from a small selection.
 *
 * Where the books come from is stated, never blurred: with the reader's consent and
 * something to go on, the API's personal picks ("Picked for you", each with its reason);
 * otherwise the shop's curated picks with their own line ("From the Shelfwise edit").
 *
 * On a wide panel the cover stands on the left and the headline, title, author, line
 * and actions sit together beside it, centred on the cover's height; narrow, the
 * headline runs across the top and the words sit beside the cover.
 *
 * Previous / next, the marks, ←/→ and a swipe on the cover change the book: the cover
 * leaves 16px sideways and is wiped in from the side it travels from, the words rise in,
 * the field recolours. Every book is rendered stacked in the same cells, so the panel
 * never changes size, and only the current one can be reached or read out. Never turns
 * by itself. The heart is the shop's own wishlist toggle: optimistic, rolled back on
 * failure, and the library beside it updates from the same cache.
 */
export function DiscoveryPanel({ curated, n }: { curated: Promise<Pick[]>; n: number }) {
  const { user } = useUser();
  const lang = useLang();
  const picks = use(curated);
  // The query the old overview and the home page's shelves already make: only shelves
  // the reader consented to come back.
  const personal = useQuery({
    queryKey: personalKeys.shelves(user?.id ?? null, ["overview"]),
    queryFn: ({ signal }) => endpoint("personal.shelves", { query: {}, signal }),
    enabled: Boolean(user),
  });

  if (personal.isPending && user) return <DiscoveryFrame n={n} source={null} />;

  const mine = personalPicks(personal.data?.shelves ?? []);
  const features: Feature[] =
    mine.length >= 3
      ? mine.map(({ book, reason }) => ({ book, line: reasonLabel(reason, lang) }))
      : picks.map(({ book, note }) => ({ book, line: note }));
  const source = mine.length >= 3 ? "personal" : "curated";

  return <DiscoveryFrame n={n} source={source} features={features} />;
}

/** The panel while the books load: same field, same size, no flash of the wrong colour. */
export function DiscoverySkeleton({ n }: { n: number }) {
  return <DiscoveryFrame n={n} source={null} />;
}

function DiscoveryFrame({
  n,
  source,
  features = [],
}: {
  n: number;
  source: "personal" | "curated" | null;
  features?: Feature[];
}) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [turned, setTurned] = useState(false);
  const timer = useRef<number | null>(null);
  const swipeFrom = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const headline = (
    <h2
      id="ed-discovery-title"
      style={{ gridArea: "head" }}
      className="self-end text-[clamp(2rem,1.5rem+1.4vw,2.75rem)] leading-[0.86] tracking-[-0.045em]"
    >
      <span className="block font-black uppercase">{t("edition.discovery.line1")}</span>
      <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
        {t("edition.discovery.line2")}
        <span className="text-[#171714]">.</span>
      </em>
    </h2>
  );

  const total = features.length;
  const current = features[index];

  const go = (n: number, direction: "next" | "prev") => {
    if (total < 2) return;
    const next = (n + total) % total;
    if (next === index) return;
    // Rapid presses: the last one wins, the one before is dropped at once.
    if (timer.current) window.clearTimeout(timer.current);
    setDir(direction);
    setLeaving(index);
    setIndex(next);
    setTurned(true);
    timer.current = window.setTimeout(() => setLeaving(null), LEAVE_MS);
  };
  const stateOf = (i: number): State =>
    i === index ? (turned ? "in" : "on") : i === leaving ? "out" : "off";

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1, "next");
    else if (e.key === "ArrowLeft") go(index - 1, "prev");
    else return;
    e.preventDefault();
  };
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") swipeFrom.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    const from = swipeFrom.current;
    swipeFrom.current = null;
    if (from === null) return;
    const dx = e.clientX - from;
    if (Math.abs(dx) >= SWIPE) go(index + (dx < 0 ? 1 : -1), dx < 0 ? "next" : "prev");
  };

  return (
    <section
      aria-labelledby="ed-discovery-title"
      data-ed-dir={dir}
      style={{ backgroundColor: FIELDS[index % FIELDS.length] }}
      className="@container relative grid content-start gap-4 overflow-hidden p-6 text-[#171714] transition-[background-color] duration-(--motion-tone) ease-page sm:p-8 lg:min-h-[clamp(23rem,50dvh,28rem)]"
    >
      <SectionLabel
        n={n}
        aside={
          source && (
            <span className="text-xs font-semibold uppercase">
              {t(
                source === "personal" ? "edition.discovery.personal" : "edition.discovery.curated",
              )}
            </span>
          )
        }
      >
        {t("edition.discovery.label")}
      </SectionLabel>

      {source === null ? (
        <div className={BODY}>
          {headline}
          <div aria-hidden style={{ gridArea: "cover" }} className="flex">
            <span className={cn(COVER_SIZE, "bg-[#171714]/10")} />
          </div>
          <span aria-hidden style={{ gridArea: "info" }} className="grid content-start gap-2">
            <span className="h-3 w-1/3 bg-[#171714]/10" />
            <span className="h-7 w-5/6 bg-[#171714]/10" />
            <span className="h-4 w-1/2 bg-[#171714]/10" />
          </span>
        </div>
      ) : total === 0 ? (
        <div className="grid content-start gap-4">
          {headline}
          <p className="max-w-xs text-lg leading-snug">{t("edition.discovery.none")}</p>
          <EditionLink href={routes.books()}>{t("edition.library.explore")}</EditionLink>
        </div>
      ) : (
        <>
          <div className={BODY}>
            {headline}
            {/* The covers, stacked; a swipe here turns the page. */}
            <div
              style={{ gridArea: "cover" }}
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (swipeFrom.current = null)}
              // Capped by the window's height, so the panel stays within a laptop screen.
              className={cn("group/cover relative touch-pan-y self-center", COVER_SIZE)}
            >
              {features.map(({ book }, i) => {
                const state = stateOf(i);
                return (
                  <div
                    key={book.id}
                    data-ed-cover=""
                    data-state={state}
                    {...quiet(state)}
                    className={cn("absolute inset-0", state === "off" && "invisible")}
                  >
                    <Link
                      href={routes.book(book.slug)}
                      tabIndex={-1}
                      aria-hidden
                      draggable={false}
                      className="absolute inset-0 block transition-[translate] duration-(--motion-standard) ease-page group-hover/cover:-translate-y-[5px]"
                    >
                      <BookCover
                        title={book.title}
                        authorNames={book.authorNames}
                        coverId={book.coverId}
                        imageUrl={book.coverUrl}
                        genreSlug={book.genre.slug}
                        fit="contain"
                        sizes="(min-width: 1024px) 240px, 40vw"
                        className="absolute inset-0 aspect-auto h-full [&_img]:drop-shadow-[0_2px_3px_rgb(0_0_0/0.22),0_18px_28px_rgb(0_0_0/0.24)]"
                      />
                    </Link>
                  </div>
                );
              })}
            </div>

            {/* The words, stacked in one cell. */}
            <div style={{ gridArea: "info" }} className="grid min-w-0 self-end @2xl:self-start">
              {features.map((feature, i) => {
                const state = stateOf(i);
                return (
                  <FeatureInfo
                    key={feature.book.id}
                    feature={feature}
                    state={state}
                    quietProps={quiet(state)}
                  />
                );
              })}
            </div>
          </div>

          <div
            role="group"
            aria-label={t("edition.discovery.controls")}
            onKeyDown={onKeyDown}
            className="mt-auto flex items-center justify-between gap-3 border-t border-[#171714]/80 pt-4"
          >
            <span aria-hidden className="text-sm font-semibold tabular-nums">
              <span className="inline-block overflow-hidden align-bottom">
                <span key={index} data-ed-roll={turned ? "" : undefined} className="inline-block">
                  {pad2(index + 1)}
                </span>
              </span>
              <span className="opacity-60">&nbsp;/ {pad2(total)}</span>
            </span>
            <span className="hidden items-center gap-1 @xs:flex">
              {features.map(({ book }, i) => (
                <button
                  key={book.id}
                  type="button"
                  aria-label={t("edition.discovery.goto", { n: i + 1, title: book.title })}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => go(i, i > index ? "next" : "prev")}
                  className="group/mark grid h-8 w-4 place-items-center focus-visible:outline-2 focus-visible:outline-[#171714]"
                >
                  <span
                    className={cn(
                      "h-1 w-full origin-left bg-[#171714] transition-[opacity,scale] duration-[250ms] ease-page motion-reduce:transition-none",
                      i === index
                        ? "opacity-100"
                        : "scale-x-75 opacity-30 group-hover/mark:opacity-60",
                    )}
                  />
                </button>
              ))}
            </span>
            <span className="flex gap-2">
              {(["prev", "next"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={total < 2}
                  aria-label={t(d === "prev" ? "edition.discovery.prev" : "edition.discovery.next")}
                  onClick={() => go(index + (d === "prev" ? -1 : 1), d)}
                  className="group/step grid size-11 place-items-center rounded-full border-2 border-[#171714] transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-[#171714] hover:text-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714] disabled:opacity-40"
                >
                  <Arrow
                    direction={d === "prev" ? "left" : "right"}
                    className={cn(
                      "transition-[translate] duration-(--motion-fast) ease-page",
                      d === "prev"
                        ? "group-hover/step:-translate-x-1"
                        : "group-hover/step:translate-x-1",
                    )}
                  />
                </button>
              ))}
            </span>
          </div>

          <p aria-live="polite" className="sr-only">
            {turned && current
              ? t("edition.discovery.now", {
                  n: index + 1,
                  total,
                  title: current.book.title,
                  author: current.book.authorNames,
                })
              : ""}
          </p>
        </>
      )}
    </section>
  );
}

/**
 * The panel's body as named areas. Narrow: the headline across the top, then the cover
 * and the words side by side. Wide (@2xl): the cover on the left; the headline and the
 * words beside it, centred on its height by the two flexible rows around them.
 */
const BODY = cn(
  "grid grid-cols-[minmax(0,0.78fr)_minmax(0,1fr)] gap-x-5 gap-y-4",
  "[grid-template-areas:'head_head'_'cover_info']",
  "@2xl:grid-cols-[auto_minmax(0,1fr)] @2xl:grid-rows-[1fr_auto_auto_1fr] @2xl:gap-x-10 @2xl:gap-y-5",
  "@2xl:[grid-template-areas:'cover_.'_'cover_head'_'cover_info'_'cover_.']",
);

/** The cover's frame: 2:3, capped by the window's height so the panel fits a laptop. */
const COVER_SIZE =
  "aspect-[2/3] w-full max-w-[calc(min(34dvh,18.5rem)/1.5)] @2xl:w-[calc(min(34dvh,18.5rem)/1.5)]";

/** Layers that are not the current book: hidden, out of the tab order, not read out. */
const quiet = (state: State) =>
  state === "off" || state === "out" ? { "aria-hidden": true as const, inert: true } : {};

const k = (n: number) => ({ "--k": n }) as CSSProperties;

function FeatureInfo({
  feature: { book, line },
  state,
  quietProps,
}: {
  feature: Feature;
  state: State;
  quietProps: ReturnType<typeof quiet>;
}) {
  const t = useT();
  const genreName = useGenreName();
  const wishlist = useWishlist();
  const saved = wishlist.has(book.id);
  return (
    <div
      data-ed-info=""
      data-state={state}
      {...quietProps}
      className={cn(
        "col-start-1 row-start-1 grid content-start gap-3",
        state === "off" && "invisible",
      )}
    >
      <p style={k(0)} className="text-xs font-semibold uppercase">
        {genreName(book.genre.slug, book.genre.name)}
      </p>
      <div style={k(1)} className="grid gap-1">
        <p className="line-clamp-3 font-editorial text-[clamp(1.5rem,1.2rem+0.9vw,2.125rem)] leading-[0.98] text-balance italic">
          <Link
            href={routes.book(book.slug)}
            className="decoration-2 underline-offset-[0.12em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171714]"
          >
            {book.title}
          </Link>
        </p>
        <p className="line-clamp-2 text-sm font-medium">{book.authorNames}</p>
      </div>
      {line && (
        <p
          style={k(2)}
          className="line-clamp-2 border-l-2 border-[#171714] pl-3 text-sm leading-snug @2xl:line-clamp-3 @2xl:text-base"
        >
          {line}
        </p>
      )}
      <div style={k(3)} className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
        <button
          type="button"
          onClick={() => wishlist.toggle(book)}
          aria-pressed={saved}
          aria-label={t(saved ? "heart.remove" : "heart.add", { title: book.title })}
          className={cn(
            "inline-flex h-10 items-center gap-2 border-2 border-[#171714] px-3 text-xs font-bold uppercase transition-[background-color,color] duration-(--motion-fast) ease-page",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]",
            saved ? "bg-[#171714] text-[#f3f0e7]" : "hover:bg-[#171714]/10",
          )}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-4">
            <path
              d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"
              fill="currentColor"
              fillOpacity={saved ? 1 : 0}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              className="transition-[fill-opacity] duration-(--motion-hover) ease-page"
            />
          </svg>
          {t(saved ? "edition.discovery.saved" : "edition.discovery.save")}
        </button>
        <Link
          href={routes.book(book.slug)}
          className="group/view inline-flex items-center gap-1.5 text-xs font-bold uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]"
        >
          {t("edition.discovery.view")}
          <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/view:translate-x-(--hover-nudge)" />
        </Link>
      </div>
    </div>
  );
}
