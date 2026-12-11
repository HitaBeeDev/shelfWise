"use client";

import { useRef } from "react";

import { EASE } from "@/lib/motion";

import { reduced } from "./reduced";

export function useCardWobble() {
  const wobbleRef = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const wobble = () => {
    if (reduced() || !wobbleRef.current) return;
    animation.current?.cancel();
    animation.current = wobbleRef.current.animate(
      [{ rotate: "0deg" }, { rotate: "2.25deg" }, { rotate: "0deg" }],
      { duration: 460, easing: EASE },
    );
  };
  return { wobbleRef, wobble };
}
