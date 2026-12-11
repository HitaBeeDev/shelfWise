import { CartContents } from "@/components/shop/cart/CartContents/CartContents";
import { T } from "@/i18n/client/T";
import { privateMetadata } from "@/i18n/server/private-metadata";

export const generateMetadata = privateMetadata("cartPage.title");

export default function CartPage() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6">
      <h1 className="font-serif text-4xl tracking-tight">
        <T k="cartPage.title" />
      </h1>
      <CartContents layout="page" />
    </div>
  );
}
