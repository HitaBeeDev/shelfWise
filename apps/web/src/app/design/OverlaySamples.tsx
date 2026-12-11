import { useState } from "react";

import { PriceTag } from "@/components/shop/PriceTag/PriceTag";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { Tooltip } from "@/components/ui/Tooltip";

import { ToastSamples } from "./ToastSamples";

export function OverlaySamples() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setDialogOpen(true)}>
          Open dialog
        </Button>
        <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
          Open cart drawer
        </Button>
        <ToastSamples />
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
    </>
  );
}
