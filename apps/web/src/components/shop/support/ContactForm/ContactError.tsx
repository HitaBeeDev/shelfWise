export function ContactError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="border-l-2 border-vermilion bg-vermilion/[0.06] px-3 py-2 text-sm text-ink"
    >
      {message}
    </p>
  );
}
