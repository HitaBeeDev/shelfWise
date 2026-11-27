import type { ReactNode } from "react";

/** The frame every sign-in / register / password page shares. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 px-4 py-14 sm:py-20">
      <header className="grid gap-2 text-center">
        <h1 className="font-serif text-4xl tracking-tight">{title}</h1>
        {description && <p className="text-ink-muted">{description}</p>}
      </header>
      <div className="grid gap-5 rounded-md border border-line bg-surface p-6 shadow-sm">
        {children}
      </div>
      {footer && <div className="text-center text-sm text-ink-muted">{footer}</div>}
    </div>
  );
}
