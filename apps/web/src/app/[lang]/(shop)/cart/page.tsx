import type { Metadata } from "next";

import { CartContents } from "@/components/shop/cart/CartContents";
import { T } from "@/i18n/client";
import { getServerT } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/cart">): Promise<Metadata> {
  const t = await getServerT(params);
  return { title: t("cartPage.title"), robots: { index: false, follow: false } };
}

/** The cart lives on the server (guest cookie or account) and is read on the client. */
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
