import { DiscoveryFrame } from "./DiscoveryFrame";

/** Same field and size, so there's no flash of the wrong colour. */
export function DiscoverySkeleton({ n }: { n: number }) {
  return <DiscoveryFrame n={n} source={null} />;
}
