import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";

export function FieldSamples() {
  return (
    <div className="grid max-w-md gap-4">
      <Input placeholder="Search: ein spannender Krimi unter 12 Euro" />
      <Input aria-invalid defaultValue="not-an-email" />
      <Textarea placeholder="Write a review…" />
      <Select defaultValue="relevance" aria-label="Sort by">
        <option value="relevance">Relevance</option>
        <option value="price-asc">Price: low to high</option>
        <option value="newest">Newest</option>
      </Select>
      <Checkbox label="In stock only" description="Hide books we can't ship today" />
    </div>
  );
}
