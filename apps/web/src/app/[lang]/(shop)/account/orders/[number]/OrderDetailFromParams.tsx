import { OrderDetail } from "@/components/account/OrderDetail";

type Params = PageProps<"/[lang]/account/orders/[number]">["params"];

export async function OrderDetailFromParams({ params }: { params: Params }) {
  return <OrderDetail number={decodeURIComponent((await params).number)} />;
}
