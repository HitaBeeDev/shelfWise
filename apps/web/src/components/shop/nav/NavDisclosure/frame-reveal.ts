export function frameReveal(drop: "deep" | "short", open: boolean) {
  return [
    "border-2 border-ink bg-surface p-2 shadow-[4px_4px_0_var(--color-ink)]",
    // Hidden → shown restarts @starting-style, so it reveals on every open. The mask leaves
    // room for the offset shadow.
    "transition-[clip-path,opacity,translate,display] transition-discrete ease-page [clip-path:inset(0_-8px_-8px_-8px)] starting:opacity-0 starting:[clip-path:inset(0_0_100%_0)]",
    drop === "deep"
      ? [
          "starting:-translate-y-2.5",
          open
            ? "duration-(--motion-overlay)"
            : "-translate-y-2.5 opacity-0 duration-(--motion-overlay-out) [clip-path:inset(0_0_100%_0)]",
        ]
      : [
          "motion-reduce:transition-none starting:-translate-y-1.5",
          open
            ? "duration-300"
            : "-translate-y-1.5 opacity-0 duration-[190ms] [clip-path:inset(0_0_100%_0)]",
        ],
  ];
}
