"use client";

export function PrivacyMark({ shared }: { shared: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
      {shared ? (
        <path
          d="M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      ) : (
        <>
          <rect
            x="3.5"
            y="7"
            width="9"
            height="6.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M5.5 7V5a2.5 2.5 0 015 0v2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </>
      )}
    </svg>
  );
}
