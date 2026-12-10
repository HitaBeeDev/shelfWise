import { ReturnForm } from "@/components/account/ReturnForm";

type Params = PageProps<"/[lang]/account/orders/[number]/return">["params"];

export async function ReturnFormFromParams({ params }: { params: Params }) {
  return <ReturnForm number={decodeURIComponent((await params).number)} />;
}
