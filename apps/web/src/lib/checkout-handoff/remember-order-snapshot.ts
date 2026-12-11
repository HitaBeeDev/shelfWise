import { snapshotKey } from "./checkout-handoff.constants";
import { OrderSnapshot } from "./checkout-handoff.types";

export function rememberOrderSnapshot(orderNumber: string, snapshot: OrderSnapshot) {
  try {
    sessionStorage.setItem(snapshotKey(orderNumber), JSON.stringify(snapshot));
  } catch {
    // Storage blocked: the confirmation page shows the number and status only.
  }
}
