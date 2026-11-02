import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Showcase } from "./Showcase";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

/** Living style guide for the design system. Dev only; 404 in production builds. */
export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Showcase />;
}
