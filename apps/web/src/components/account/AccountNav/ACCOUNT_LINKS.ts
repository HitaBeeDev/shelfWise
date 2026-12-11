"use client";

import { ACCOUNT_GROUPS } from "./AccountNav.constants";
import { NavLink } from "./AccountNav.types";

export const ACCOUNT_LINKS: NavLink[] = ACCOUNT_GROUPS.flatMap((g) => g.links);
