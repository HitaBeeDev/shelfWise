import { supportTopicSchema } from "@shelfwise/shared";

import { ContactForm } from "@/components/shop/support/ContactForm/ContactForm";
import { firstParam } from "@/lib/first-param";

type SearchParams = PageProps<"/[lang]/support">["searchParams"];

export async function ContactFormFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const topic = supportTopicSchema.safeParse(firstParam(params.topic));
  return (
    <ContactForm
      orderNumber={firstParam(params.order)?.slice(0, 20)}
      topic={topic.success ? topic.data : undefined}
    />
  );
}
