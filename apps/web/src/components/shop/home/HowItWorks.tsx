/**
 * How Shelfwise finds your books, in three honest steps: each one is something the
 * results page really shows (interpreted chips, "why this result", in-stock books only).
 */
const STEPS = [
  {
    title: "Describe what you want",
    body: "Mood, plot, price, length, language, or “like The Hobbit but…”. In English or German.",
  },
  {
    title: "See what we understood",
    body: "Your request becomes chips like “Under €15” or “Mystery”. Remove one to widen the search.",
  },
  {
    title: "Explore matching books",
    body: "Only books in stock, best matches first, each with the reasons it matched.",
  },
] as const;

export function HowItWorks() {
  return (
    <ol className="grid gap-4 sm:grid-cols-3 sm:gap-6">
      {STEPS.map(({ title, body }, i) => (
        <li key={title} className="grid content-start gap-2 border-t border-line pt-4">
          <span className="font-mono text-xs text-accent">0{i + 1}</span>
          <h3 className="font-serif text-xl tracking-tight">{title}</h3>
          <p className="text-sm text-pretty text-ink-muted">{body}</p>
        </li>
      ))}
    </ol>
  );
}
