"use client";

import { type ComponentProps } from "react";

import { type MessageKey } from "../messages/messages.types";
import { useT } from "./use-t";

export function Landmark({
  as: Tag = "nav",
  labelKey,
  ...props
}: { as?: "nav" | "aside" | "section"; labelKey: MessageKey } & Omit<
  ComponentProps<"nav">,
  "aria-label"
>) {
  const t = useT();
  return <Tag aria-label={t(labelKey)} {...props} />;
}
