"use client";

import { useEffect, useState } from "react";

/** The sticky header's height: a box behind it no longer counts as visible. */
const HEADER_PX = 72;

/**
 * True while the element with this id is on screen below the sticky header (and before
 * it has been measured). One IntersectionObserver, no scroll listener; the element may
 * stream in or be replaced (a skeleton, then the real box), so whichever is there is
 * followed. The header never changes height when this flips, so nothing moves under the
 * threshold and it can't flicker.
 */
export function useSearchInView(id: string, watch: boolean): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!watch) return;
    const intersection = new IntersectionObserver(
      ([entry]) => setVisible(entry?.isIntersecting ?? true),
      { rootMargin: `-${HEADER_PX}px 0px 0px 0px` },
    );
    let observed: Element | null = null;
    const attach = () => {
      const target = document.getElementById(id);
      if (target === observed) return;
      if (observed) intersection.unobserve(observed);
      observed = target;
      if (target) intersection.observe(target);
    };
    attach();
    const mutations = new MutationObserver(attach);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      intersection.disconnect();
    };
  }, [id, watch]);
  return watch ? visible : true;
}
