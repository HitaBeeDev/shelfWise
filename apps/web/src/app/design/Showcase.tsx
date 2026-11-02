"use client";

import { type ReactNode, useState } from "react";

import { BookCover } from "@/components/shop/BookCover";
import { PriceTag } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { Dialog } from "@/components/ui/Dialog";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { Textarea } from "@/components/ui/Textarea";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useToast } from "@/components/ui/Toast";
import { Tooltip } from "@/components/ui/Tooltip";
import { ApiError } from "@/lib/api-error";

import { FormDemo } from "./FormDemo";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line pt-8">
      <h2 className="font-serif text-2xl">{title}</h2>
      {children}
    </section>
  );
}

const SWATCHES = [
  ["paper", "bg-paper"],
  ["surface", "bg-surface"],
  ["sunken", "bg-surface-sunken"],
  ["ink", "bg-ink"],
  ["muted", "bg-ink-muted"],
  ["line", "bg-line-strong"],
  ["accent", "bg-accent"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["danger", "bg-danger"],
  ["star", "bg-star"],
] as const;

export function Showcase() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toast = useToast();

  return (
    <main className="mx-auto grid w-full max-w-5xl gap-10 px-4 py-12 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-widest text-ink-muted uppercase">Dev only</p>
          <h1 className="font-serif text-5xl tracking-tight">Shelfwise design system</h1>
        </div>
        <ThemeToggle />
      </header>

      <Section title="Colour">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {SWATCHES.map(([name, bg]) => (
            <div key={name} className="grid gap-1.5">
              <div className={`h-14 rounded-sm border border-line ${bg}`} />
              <span className="text-xs text-ink-muted">{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div className="grid gap-3">
          <p className="font-serif text-6xl tracking-tight">Der Name der Rose</p>
          <p className="font-serif text-3xl">A cozy mystery set in winter</p>
          <p className="max-w-prose text-base text-ink">
            Body text in Instrument Sans. Umlauts and ß render properly: Über die Brücke, Straße,
            Fräulein Müller. Prices use tabular numbers so columns line up.
          </p>
          <p className="font-mono text-sm text-ink-muted">
            ISBN 978-3-446-23779-1 · SW-2026-000123
          </p>
        </div>
      </Section>

      <Section title="Buttons">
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
      </Section>

      <Section title="Form fields">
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
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge>Paperback</Badge>
          <Badge variant="accent">Like: The Hobbit</Badge>
          <Badge variant="success">In stock</Badge>
          <Badge variant="warning">Only 3 left</Badge>
          <Badge variant="danger">Sold out</Badge>
          <Badge variant="outline">Deutsch</Badge>
        </div>
      </Section>

      <Section title="Book covers + price">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {[
            {
              title: "The Hobbit",
              author: "J. R. R. Tolkien",
              coverId: 14627509,
              genre: "fantasy",
            },
            {
              title: "Der Name der Rose",
              author: "Umberto Eco",
              coverId: null,
              genre: "historical",
            },
            {
              title: "A Very Long Title That Has To Wrap Over Several Lines Gracefully",
              author: "Haruki Murakami, Jay Rubin",
              coverId: null,
              genre: "literary",
            },
            {
              title: "Tod auf dem Nil",
              author: "Agatha Christie",
              coverId: null,
              genre: "mystery",
            },
          ].map((book) => (
            <Card key={book.title} padding="sm" className="grid gap-3">
              <BookCover
                title={book.title}
                authorNames={book.author}
                coverId={book.coverId}
                genreSlug={book.genre}
                sizes="(min-width: 640px) 220px, 45vw"
              />
              <div className="grid gap-1">
                <p className="line-clamp-2 font-serif leading-snug">{book.title}</p>
                <p className="text-xs text-ink-muted">{book.author}</p>
              </div>
              <PriceTag cents={1299} size="sm" />
            </Card>
          ))}
        </div>
        <PriceTag cents={2400} size="lg" />
      </Section>

      <Section title="Overlays">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open dialog
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Open cart drawer
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast({
                title: "Added to cart",
                description: "The Hobbit (Paperback)",
                variant: "success",
                action: { label: "Undo", onClick: () => undefined },
              })
            }
          >
            Show toast
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast({
                title: "Couldn't update your cart",
                variant: "error",
                description: "Your change was undone.",
              })
            }
          >
            Error toast
          </Button>
          <Tooltip content="Fixed price by law (Buchpreisbindung)">
            <Button variant="ghost">Why no discounts?</Button>
          </Tooltip>
        </div>
        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Remove from cart?"
          description="Der Name der Rose (Hardcover) will be removed."
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                Keep it
              </Button>
              <Button variant="danger" onClick={() => setDialogOpen(false)}>
                Remove
              </Button>
            </>
          }
        />
        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title="Your cart"
          footer={
            <div className="grid gap-3">
              <div className="flex items-end justify-between">
                <span className="text-sm text-ink-muted">Subtotal</span>
                <PriceTag cents={3699} />
              </div>
              <Button size="lg" className="w-full">
                Checkout
              </Button>
            </div>
          }
        >
          <EmptyState title="Your cart is empty" description="Find something to read." />
        </Drawer>
      </Section>

      <Section title="Tabs">
        <Tabs
          label="Book details"
          tabs={[
            { id: "about", label: "About", content: <p className="text-sm">Description…</p> },
            { id: "details", label: "Details", content: <p className="text-sm">ISBN, pages…</p> },
            { id: "reviews", label: "Reviews (12)", content: <p className="text-sm">Reviews…</p> },
          ]}
        />
      </Section>

      <Section title="Pagination">
        <Pagination page={5} totalPages={20} hrefForPage={(p) => `/design?page=${p}`} />
      </Section>

      <Section title="Forms">
        <FormDemo />
      </Section>

      <Section title="Loading, empty, error">
        <div className="grid gap-6 md:grid-cols-3">
          <SkeletonGroup label="Loading books…" className="grid grid-cols-2 gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="grid gap-2">
                <Skeleton className="aspect-[2/3] w-full" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </SkeletonGroup>
          <EmptyState
            title="No books match"
            description="Try removing the “Under 200 pages” filter."
            action={
              <Button variant="secondary" size="sm">
                Clear filters
              </Button>
            }
          />
          <ErrorState
            error={
              new ApiError({
                statusCode: 503,
                error: "Service Unavailable",
                message: "Down",
                requestId: "req_7f3a9c",
              })
            }
            onRetry={() => undefined}
          />
        </div>
      </Section>
    </main>
  );
}
