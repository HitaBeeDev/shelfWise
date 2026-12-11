"use client";

import { useUser } from "@/components/providers/auth/use-user";

import { usePersonalization } from "../use-personalization";
import { useViewHistory } from "../use-view-history";
import { ConsentOptIn } from "./ConsentOptIn";
import { OptIn } from "./OptIn";
import { Shelves } from "./Shelves";

/**
 * Client-side because the page itself is static. Waits for the session, so a signed-in
 * reader never gets the guest answer first. At most one opt-in line.
 */
export function PersonalShelves() {
  const history = useViewHistory();
  const { user } = useUser();
  const personalization = usePersonalization();
  // Signed in: wait for the consent state, so the right line shows from the start.
  const ready = history !== null && (user === null || personalization !== null);
  return (
    <>
      {history && <Shelves viewed={history.browserViewed} consent={personalization?.enabled} />}
      {ready && personalization && !personalization.enabled ? (
        <ConsentOptIn />
      ) : (
        ready && !history.remembering && <OptIn />
      )}
    </>
  );
}
