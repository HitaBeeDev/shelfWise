import { cn } from "@/lib/utils";

/** "In stock" / "Only 3 left" / "Sold out" (dates: DeliveryEstimate), with a coloured dot (not colour alone: text too). */
export function StockState({ stock, className }: { stock: number; className?: string }) {
  const state =
    stock === 0
      ? { label: "Sold out", tone: "bg-danger", text: "text-danger" }
      : stock <= 3
        ? { label: `Only ${stock} left`, tone: "bg-warning", text: "text-warning" }
        : { label: "In stock", tone: "bg-success", text: "text-success" };

  return (
    <p className={cn("flex items-center gap-2 text-sm font-medium", state.text, className)}>
      <span aria-hidden className={cn("size-2 rounded-full", state.tone)} />
      {state.label}
    </p>
  );
}
