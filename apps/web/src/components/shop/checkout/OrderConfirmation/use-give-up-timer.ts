"use client";

import { useEffect, useState } from "react";

import { GIVE_UP_AFTER_MS } from "./OrderConfirmation.constants";

/** A timer, not Date.now() in render. */
export function useGiveUpTimer() {
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return gaveUp;
}
