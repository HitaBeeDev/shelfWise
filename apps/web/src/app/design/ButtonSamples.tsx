import { Button } from "@/components/ui/Button";

export function ButtonSamples() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Add to cart</Button>
      <Button variant="secondary">Save for later</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="danger">Delete book</Button>
      <Button variant="link">View all formats</Button>
      <Button loading>Paying…</Button>
      <Button size="sm">Small</Button>
      <Button size="lg">Large</Button>
    </div>
  );
}
