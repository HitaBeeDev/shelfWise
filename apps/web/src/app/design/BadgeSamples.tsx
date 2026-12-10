import { Badge } from "@/components/ui/Badge";

export function BadgeSamples() {
  return (
    <div className="flex flex-wrap gap-2">
      <Badge>Paperback</Badge>
      <Badge variant="accent">Like: The Hobbit</Badge>
      <Badge variant="success">In stock</Badge>
      <Badge variant="warning">Only 3 left</Badge>
      <Badge variant="danger">Sold out</Badge>
      <Badge variant="outline">Deutsch</Badge>
    </div>
  );
}
