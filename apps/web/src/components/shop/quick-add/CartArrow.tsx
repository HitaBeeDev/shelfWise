export function CartArrow() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className="size-3.5 shrink-0 transition-[translate] duration-(--motion-fast) ease-page group-hover/add:translate-x-(--hover-nudge) group-focus-visible/add:translate-x-(--hover-nudge)"
    >
      <path
        d="M2 8h11M9 4l4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="square"
      />
    </svg>
  );
}
