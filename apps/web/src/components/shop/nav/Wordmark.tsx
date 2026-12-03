import { cn } from "@/lib/utils";

/**
 * ★ The Shelfwise wordmark: "shelf" in heavy lowercase grotesk, tightly tracked, "wise"
 * in italic serif, and a vermilion square for the full stop. The two type voices of the
 * whole identity in one word. Decorative spans; the link around it carries the name.
 *
 * `reveal` (the footer's large signature): each part sits in its own mask, so the home
 * page's scroll reveals can raise "shelf", then "wise", then set the square down. The
 * masks (clip-paths) leave room for the italic's overhang and descender; the letters,
 * spacing and baseline are exactly the header's.
 */
export function Wordmark({ className, reveal = false }: { className?: string; reveal?: boolean }) {
  const shelf = <span className="font-black tracking-[-0.06em]">shelf</span>;
  const wise = <span className="font-editorial font-normal tracking-[-0.01em] italic">wise</span>;
  const dot = <span className="ml-[0.06em] inline-block size-[0.2em] bg-vermilion" />;
  if (!reveal) {
    return (
      <span aria-hidden className={cn("inline-flex items-baseline leading-none", className)}>
        {shelf}
        {wise}
        {dot}
      </span>
    );
  }
  // Masks are clip-paths, not overflow: hidden, so the parts keep their shared baseline.
  return (
    <span aria-hidden className={cn("inline-flex items-baseline leading-none", className)}>
      <span
        data-scroll="sign"
        className="inline-block [clip-path:inset(-0.1em_-0.04em_-0.06em_-0.04em)]"
      >
        <span className="inline-block">{shelf}</span>
      </span>
      <span
        data-scroll="sign"
        data-scroll-delay={80}
        className="inline-block [clip-path:inset(-0.1em_-0.08em_-0.24em_-0.06em)]"
      >
        <span className="inline-block">{wise}</span>
      </span>
      <span data-scroll="stamp" data-scroll-delay={560} className="inline-block">
        {dot}
      </span>
    </span>
  );
}
