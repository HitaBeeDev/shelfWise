import { cn } from "@/lib/utils";

/**
 * ★ The Shelfwise wordmark: "shelf" in heavy lowercase grotesk, tightly tracked, "wise"
 * in italic serif, and a vermilion square for the full stop. The two type voices of the
 * whole identity in one word. Decorative spans; the link around it carries the name.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex items-baseline leading-none", className)}>
      <span className="font-black tracking-[-0.06em]">shelf</span>
      <span className="font-editorial font-normal tracking-[-0.01em] italic">wise</span>
      <span className="ml-[0.06em] inline-block size-[0.2em] bg-vermilion" />
    </span>
  );
}
