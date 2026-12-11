import { T } from "@/i18n/client/T";

export function ClubHeadline({ collectionCount }: { collectionCount: number }) {
  return (
    <div className="grid gap-4 lg:col-span-7 lg:row-start-1 lg:self-end">
      <h2
        id="feature-title"
        className="text-[clamp(2.75rem,1.2rem+4.2vw,5rem)] leading-[0.86] tracking-[-0.045em]"
      >
        {(["home.club.line1", "home.club.line2"] as const).map((k, i) => (
          <span
            key={k}
            data-scroll="mask"
            data-scroll-delay={i * 60}
            // Headroom inside the mask for German capitals' umlauts (BÜCHER),
            // taken back with a negative margin so the lines don't move.
            className="-mt-[0.14em] block overflow-hidden pt-[0.14em]"
          >
            <span className="block font-black uppercase">
              <T k={k} />
            </span>
          </span>
        ))}
        <span
          data-scroll="mask"
          data-scroll-delay={120}
          className="-mt-[0.04em] block overflow-hidden pr-[0.08em] pb-[0.14em]"
        >
          <em className="block font-editorial text-[1.08em] font-normal tracking-[0.005em] italic">
            <T k="home.club.line3" />
            <span className="text-vermilion">.</span>
          </em>
        </span>
      </h2>
      <p
        data-scroll="fade"
        data-scroll-delay={160}
        className="max-w-md text-lg leading-snug text-pretty"
      >
        <T k="home.club.note" vars={{ count: collectionCount }} />
      </p>
    </div>
  );
}
