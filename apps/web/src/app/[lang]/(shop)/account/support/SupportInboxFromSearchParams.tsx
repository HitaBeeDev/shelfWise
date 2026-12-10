import { SupportInbox } from "@/components/account/support/SupportInbox";

type SearchParams = PageProps<"/[lang]/account/support">["searchParams"];

/** `?sent=NUMBER` opens the request just sent from the contact form. */
export async function SupportInboxFromSearchParams({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const raw = (await searchParams).sent;
  const sent = Array.isArray(raw) ? raw[0] : raw;
  return <SupportInbox sent={sent ?? null} />;
}
