import { GUEST_CART_RETENTION_DAYS, SEARCH_LOG_RETENTION_DAYS } from "@shelfwise/shared";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { readImpressum } from "@/content/impressum";
import { BROWSER_STORAGE, PRIVACY_LAST_UPDATED, PROCESSORS } from "@/content/privacy";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Datenschutzerklärung",
  description: "What data Shelfwise stores, why, for how long, and who processes it.",
};

const linkClass = "text-accent underline underline-offset-4";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid scroll-mt-24 gap-3">
      <h2 id={id} className="font-serif text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** What we store, why (legal basis), and how long: one row per kind of data. */
const PROCESSING: { what: string; why: string; basis: string; kept: string }[] = [
  {
    what: "Server logs: IP address, browser, page, time",
    why: "Running the site securely, fending off attacks",
    basis: "Art. 6 (1) (f) GDPR: legitimate interest",
    kept: "As short as the hosting provider allows, at most 30 days",
  },
  {
    what: "Account: name, email, password (stored only as a one-way hash), Google ID if you linked Google",
    why: "Signing in, order history, faster checkout",
    basis: "Art. 6 (1) (b): contract",
    kept: "Until you delete your account (Settings → Delete account)",
  },
  {
    what: "Orders: email, name, shipping address, a billing address if you give a different one, delivery instructions, your DHL Postnummer if you pick up at a Packstation or Postfiliale, books, prices, gift wrap and card messages",
    why: "Delivering and invoicing your order",
    basis: "Art. 6 (1) (b): contract; (c): legal duty to keep records",
    kept: "Up to 10 years (§ 147 AO, § 257 HGB). Deleting your account removes your name, email and addresses from them",
  },
  {
    what: "Cart: the books in it, and the ones you saved for later (with when)",
    why: "Keeping your cart between visits",
    basis: "Art. 6 (1) (b): steps before a contract",
    kept: `Books you buy leave it after payment. A guest cart is deleted after ${GUEST_CART_RETENTION_DAYS} days without use; your account's cart stays until you empty it or delete your account`,
  },
  {
    what: "Back-in-stock requests: your account and the sold-out book",
    why: "Emailing you once when the book is back",
    basis:
      "Art. 6 (1) (a): consent (you click the button; signed-in accounts only, email verified)",
    kept: "Until the one email is sent, you cancel it on the book page, or you delete your account",
  },
  {
    what: "Special orders: the book you asked for (title, author, ISBN, format, your note) and our answer",
    why: "Getting a book that isn't in the shop for you, and emailing you our answer",
    basis: "Art. 6 (1) (b): steps before a contract, at your request",
    kept: "Until you remove the request (Account → Special orders) or delete your account",
  },
  {
    what: "Wishlists: your lists' names, the books on them, when you added them and your notes; for a list you share, a random link",
    why: "Keeping books for later on your account, on every device you sign in on; showing a list you share to the people you give the link (with your first name and your notes); if you turn them on for a list, emailing you when a book on it is back in stock or its price changes",
    basis: "Art. 6 (1) (b): contract (a feature of your account you use)",
    kept: "Until you take a book off or delete the list (Account → Wishlist) or delete your account. A shared link stops working as soon as you turn sharing off",
  },
  {
    what: "Postal code lookups: the postal code and country you type in an address",
    why: "Suggesting the town that goes with it, so parcels don't go astray. Our server asks the free OpenPLZ API (openplzapi.org) for the towns of that postal code, never with your name, street, email or IP address",
    basis: "Art. 6 (1) (f): legitimate interest (correct delivery addresses)",
    kept: "Not stored with you. Our server keeps the answer (postal code → towns, nothing about you) for up to a day",
  },
  {
    what: "Saved addresses: the ones you keep on your account (name, street, postal code, city, country, an optional label) and which is your default",
    why: "Offering them at checkout so you don't type them again",
    basis: "Art. 6 (1) (b): contract (a feature of your account you use)",
    kept: "Until you delete them (Account → Addresses) or your account. Checkout saves one only when you tick “Save this address”",
  },
  {
    what: "Saved payment methods: card brand, last 4 digits, expiry and the holder's name (or the last 4 of an IBAN), never a full card number or security code",
    why: "Offering them on the next payment step (demo payment provider: nothing is ever charged)",
    basis: "Art. 6 (1) (b): contract (a feature of your account you use)",
    kept: "Until you remove them (Account → Payment methods) or delete your account. Payment saves one only when you tick “Save for next time”",
  },
  {
    what: "Gift cards: the buyer's email, the recipient's name and email, the sender's name, the message, the delivery day, the balance and what it paid; the code itself only as a fingerprint",
    why: "Sending the card on the chosen day, and keeping its balance when it pays for orders",
    basis: "Art. 6 (1) (b): contract (the gift card you buy or spend)",
    kept: "Until the card expires (3 years after the end of the year it was bought). A card added to your account leaves it when you remove it or delete the account; the card keeps its balance",
  },
  {
    what: "Returns and support messages: what you write, the order it's about, and photos or screenshots you add",
    why: "Handling your return, refund or question, and answering you by email",
    basis:
      "Art. 6 (1) (b): contract (your order); for guests' questions, Art. 6 (1) (f): legitimate interest in answering",
    kept: "With the order (up to 10 years for tax records); support messages until the account is deleted or, for guests, 2 years after the answer",
  },
  {
    what: "Bookshelf: the books you put on it (from the shop or typed in), status, start and finish dates, pages read, your private rating, notes and tags, whether you own a copy, and your reading goals; files you import are read in your browser and only the rows are sent",
    why: "Keeping your own record of what you read, and telling you on a book's page that you already own it (from your orders here or a copy you marked). Your orders never mark a book as read",
    basis: "Art. 6 (1) (b): contract (a feature of your account you use)",
    kept: "Until you take a book off or delete your account. Nobody else sees it",
  },
  {
    what: "“Already bought” on a shared wishlist: which book, when, and the name you type (optional); not linked to your account",
    why: "Showing the other people with the link that a gift is taken, so nobody buys it twice. Never shown to the list's owner",
    basis:
      "Art. 6 (1) (f): legitimate interest (avoiding the same gift twice, which you ask for by marking it)",
    kept: "Until you undo the mark, or the owner takes the book off or deletes the list or account",
  },
  {
    what: "Followed authors: who you follow and since when",
    why: "Emailing you once for each new book of theirs that arrives in the shop",
    basis: "Art. 6 (1) (a): consent (you press Follow; signed-in accounts only, email verified)",
    kept: "Until you unfollow (author page or Account → Following) or delete your account",
  },
  {
    what: "Reviews: rating, text, your first name and last initial",
    why: "Showing other readers what you thought",
    basis: "Art. 6 (1) (b): contract",
    kept: "Until you delete the review or your account",
  },
  {
    what: "Personalised suggestions: what you bought, your ratings, the genres you picked, the books you opened (if you let us remember them) and the books you marked “Not interested”",
    why: "Homepage shelves picked for you (next in a series, more by your authors, books like the ones you opened, picks for you). Worked out when you open the homepage, never stored as a profile, never shared",
    basis:
      "Art. 6 (1) (a): consent. Off until you turn on “Personalised suggestions” in Settings; turning it off withdraws it at once (Art. 7 (3)), and you see the same homepage as everyone else",
    kept: "We record when you turned it on, until you turn it off. The data itself is kept as listed in the other rows (genres and hidden books until you change them or delete your account)",
  },
  {
    what: "Recently viewed: the last 12 books you opened, if you switched on “Remember books I look at” for your account",
    why: "Showing them on the homepage, with books like them, on every device you sign in on",
    basis: "Art. 6 (1) (a): consent (the switch is off until you turn it on)",
    kept: "Until you clear them or switch it off (which deletes them), or delete your account",
  },
  {
    what: "“Not interested”: the books you hid from your suggestions",
    why: "Leaving them, and books like them, out of your homepage shelves",
    basis: "Art. 6 (1) (a): consent (used only while personalised suggestions are on)",
    kept: "Until you undo it, click Show them again in Settings, or delete your account",
  },
  {
    what: "Searches: what was searched and which result was opened, not linked to your account",
    why: "Improving search results",
    basis: "Art. 6 (1) (f): legitimate interest",
    kept: `${SEARCH_LOG_RETENTION_DAYS} days`,
  },
  {
    what: "Emails we send: address and content",
    why: "Order confirmations, email verification, password resets, back-in-stock notices you asked for, answers to your special orders",
    basis: "Art. 6 (1) (b): contract",
    kept: "Sending logs at the email provider, at most 30 days",
  },
  {
    what: "Error reports: technical details, without names, emails or form contents",
    why: "Finding and fixing bugs",
    basis: "Art. 6 (1) (f): legitimate interest",
    kept: "At most 90 days",
  },
];

/**
 * Datenschutzerklärung (privacy policy, Art. 13 GDPR). English with the German legal
 * terms. The responsible person comes from the same env vars as the Impressum.
 */
export default function PrivacyPage() {
  const impressum = readImpressum();

  return (
    <article className="mx-auto grid w-full max-w-3xl gap-12 px-4 py-14 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Datenschutzerklärung</h1>
        <p className="text-lg text-ink-muted">
          Privacy policy: what data Shelfwise stores, why, for how long, and who helps us process
          it.
        </p>
        <p className="text-sm text-ink-muted">Last updated: {PRIVACY_LAST_UPDATED}</p>
      </header>

      <Section id="in-short" title="In short">
        <ul className="grid list-disc gap-1.5 pl-5">
          <li>
            Shelfwise is a <strong>demo shop</strong> for a portfolio: payments are simulated (or
            Stripe test mode) and nothing is shipped. Please don&apos;t enter real card details.
          </li>
          <li>
            We store only what the shop needs to work. No advertising, no tracking, no analytics.
          </li>
          <li>
            We use only strictly necessary cookies, so there is no cookie banner. Everything stored
            in your browser is listed below.
          </li>
          <li>You can delete your account, and your personal data with it, at any time.</li>
        </ul>
      </Section>

      <Section id="controller" title="Who is responsible (Verantwortlicher)">
        {impressum.ok ? (
          <address className="leading-relaxed not-italic">
            {impressum.details.name}
            <br />
            {impressum.details.street}
            <br />
            {impressum.details.postalCity}
            <br />
            Email:{" "}
            <a href={`mailto:${impressum.details.email}`} className={linkClass}>
              {impressum.details.email}
            </a>
          </address>
        ) : (
          <p className="text-ink-muted">
            The contact details are on the{" "}
            <Link href={routes.impressum()} className={linkClass}>
              Impressum
            </Link>{" "}
            page.
          </p>
        )}
      </Section>

      <Section id="data" title="What we store, why, and for how long">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">
              Data we process, purpose, legal basis and retention
            </caption>
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Data
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Why
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Legal basis
                </th>
                <th scope="col" className="py-2 font-medium">
                  Kept for
                </th>
              </tr>
            </thead>
            <tbody className="align-top">
              {PROCESSING.map((row) => (
                <tr key={row.what} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 font-normal">
                    {row.what}
                  </th>
                  <td className="py-3 pr-4">{row.why}</td>
                  <td className="py-3 pr-4 text-ink-muted">{row.basis}</td>
                  <td className="py-3">{row.kept}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-ink-muted">
          Payments: you enter card details directly with Stripe. We only learn whether a payment
          succeeded, never your card number.
        </p>
      </Section>

      <Section id="processors" title="Who processes data for us">
        <p>
          These services work on our behalf under data processing agreements (Art. 28 GDPR). Where
          data leaves the EU, the legal basis is named.
        </p>
        <ul className="grid gap-3">
          {PROCESSORS.map((p) => (
            <li key={p.name} className="grid gap-1 rounded-md border border-line p-4 text-sm">
              <p className="font-medium text-ink">
                {p.name}{" "}
                <a
                  href={p.policyUrl}
                  rel="noopener"
                  className="ml-1 text-xs font-normal text-accent underline"
                >
                  privacy policy
                </a>
              </p>
              <p>
                <span className="text-ink-muted">For: </span>
                {p.purpose}
              </p>
              <p>
                <span className="text-ink-muted">Data: </span>
                {p.data}
              </p>
              <p>
                <span className="text-ink-muted">Outside the EU: </span>
                {p.transfer}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-muted">
          Book covers and data come from Open Library (Internet Archive). Covers are fetched by our
          server and delivered from our own domain, so your IP address is not sent to Open Library.
          Fonts are hosted by us as well, not loaded from Google.
        </p>
      </Section>

      <Section id="browser" title="What we store in your browser">
        <p>
          Only what the shop needs to work or a setting you chose (§ 25 (2) TDDDG), so we don&apos;t
          ask for consent. Nothing here tracks you.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">Cookies and browser storage</caption>
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Name
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Type
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Purpose
                </th>
                <th scope="col" className="py-2 font-medium">
                  Lifetime
                </th>
              </tr>
            </thead>
            <tbody className="align-top">
              {BROWSER_STORAGE.map((item) => (
                <tr key={item.name} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 font-mono text-xs font-normal">
                    {item.name}
                  </th>
                  <td className="py-3 pr-4 text-ink-muted">{item.kind}</td>
                  <td className="py-3 pr-4">{item.purpose}</td>
                  <td className="py-3">{item.lifetime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="rights" title="Your rights">
        <p>You can ask us at any time to:</p>
        <ul className="grid list-disc gap-1 pl-5">
          <li>tell you what data we have about you (Art. 15 GDPR)</li>
          <li>correct it (Art. 16)</li>
          <li>delete it (Art. 17); you can also delete your account yourself in Settings</li>
          <li>limit how we use it (Art. 18)</li>
          <li>give it to you in a machine-readable format (Art. 20)</li>
          <li>stop processing based on legitimate interest (objection, Art. 21)</li>
          <li>
            withdraw a consent at any time, with effect from then on (Art. 7 (3)); for personalised
            suggestions, just turn them off in Settings
          </li>
        </ul>
        <p>
          Write to the email address above. You can also complain to a data protection supervisory
          authority, for example the one in the German state where you live (Art. 77 GDPR).
        </p>
        <p className="text-sm text-ink-muted">
          We don&apos;t make automated decisions about you, and you don&apos;t have to give us any
          data to browse the shop. An email address and a shipping address are needed to place an
          order.
        </p>
      </Section>
    </article>
  );
}
