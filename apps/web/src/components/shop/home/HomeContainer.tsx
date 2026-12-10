import type { ReactNode } from "react";

interface HomeContainerProps {
  className?: string;
  children: ReactNode;
}

/** Same width and side padding as the header, so their edges line up. */
export function HomeContainer({ className, children }: HomeContainerProps) {
  return (
    <div className={`mx-auto w-full max-w-shell px-6 md:px-12 xl:px-16 ${className ?? ""}`}>
      {children}
    </div>
  );
}
