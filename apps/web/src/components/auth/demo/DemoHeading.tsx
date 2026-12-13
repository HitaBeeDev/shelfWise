import { T } from "@/i18n/client/T";

export function DemoHeading({ id }: { id: string }) {
  return (
    <>
      <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-ink-muted uppercase">
        <T k="demoGuest.kicker" />
      </p>
      <h2 id={id} className="text-[1.75rem] leading-none font-semibold tracking-[-0.025em]">
        <T k="demoGuest.title" />{" "}
        <em className="font-editorial text-[1.1em] font-normal tracking-[0.005em] italic">
          <T k="demoGuest.titleEmphasis" />
        </em>
        <span className="text-vermilion">.</span>
      </h2>
    </>
  );
}
